import {CfWorkerJsonSchemaValidator} from '@modelcontextprotocol/sdk/validation/cfworker';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {z} from 'zod';

declare const PUBLIC_TOKENS: Record<string,string>;
const tokens = PUBLIC_TOKENS;
const names = Object.keys(tokens);
const token = z.enum(names as [string,...string[]]);
const patterns = {
  table: {guidance:'Keep headers aligned, allow horizontal overflow on narrow screens and paginate below rows. Reset pagination when filters change. Distinguish no records from no matches.',tokens:['--emf-radius-table','--emf-color-bg-table-hover']},
  form: {guidance:'Mark required fields, keep disabled values legible and retain input on validation errors. Stack related columns in reading order on narrow screens.',tokens:['--emf-form-item-margin-bottom','--emf-color-text']},
  dialog: {guidance:'Use a title, move focus into the dialog, provide Cancel and a distinct primary action, then restore focus to the trigger. Confirm destructive actions separately.',tokens:['--emf-color-primary','--emf-color-primary-hover','--emf-color-warning-bg']},
  navigation: {guidance:'Show a breadcrumb above the content card, indicate the current destination with text and styling, and keep keyboard focus visible.',tokens:['--emf-color-brand-deep','--emf-color-bg-page','--emf-color-bg-container']}
};
const annotations={readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true};
const respond=(data:unknown,isError=false)=>({content:[{type:'text' as const,text:JSON.stringify(data)}],isError});
const groups=['color','radius','spacing','typography'] as const;
function group(name:string) {
  if(name.startsWith('--emf-color-')) return 'color';
  if(name.startsWith('--emf-radius-')) return 'radius';
  return name==='--emf-font-family'?'typography':'spacing';
}
const properties = {
  color:'color','background-color':'color','border-color':'color',
  'border-radius':'radius',margin:'spacing','margin-bottom':'spacing',padding:'spacing',gap:'spacing','font-family':'typography'
} as const;
const style=z.object({
  property:z.enum(Object.keys(properties) as [keyof typeof properties,...(keyof typeof properties)[]]),
  token, value:z.string().trim().min(1).max(128).regex(/^(?:var\(--emf-[a-z0-9-]+\)|#[a-fA-F0-9]{3,8}|rgba?\([0-9., %]+\)|[0-9.]+(?:px|rem|em|%)?|[a-zA-Z" ',\-]+)$/)
}).strict();

function createServer(){
  const server=new McpServer({name:'emf-design',version:'1.1.0'},{jsonSchemaValidator:new CfWorkerJsonSchemaValidator()});
  server.registerTool('get_design_tokens',{
    description:'Read public EMF CSS declarations. Supply a full variable name or group, or omit both to list all tokens.',
    annotations,inputSchema:z.object({name:token.optional(),group:z.enum(groups).optional()}).strict()
  },({name,group:filter})=>{
    if(name && filter)return respond('Choose a name or a group, not both.',true);
    return respond(Object.fromEntries(names.filter(n=>(!name||n===name)&&(!filter||group(n)===filter)).map(n=>[n,tokens[n]])));
  });
  server.registerTool('get_component_patterns',{
    description:'Read public EMF design guidance and token names for one component.',
    annotations,inputSchema:z.object({component:z.enum(['table','form','dialog','navigation'])}).strict()
  },({component})=>respond(patterns[component]));
  server.registerTool('validate_ui_styles',{
    description:'Compare individual public CSS values against explicitly selected EMF tokens by literal value or var() reference. Never send files, personal data or whole stylesheets. Does not compute browser styles.',
    annotations,inputSchema:z.object({styles:z.array(style).min(1).max(20)}).strict()
  },({styles})=>{
    if(styles.some(s=>properties[s.property]!==group(s.token))) return respond('Choose a compatible property and token family.',true);
    return respond(styles.map(({property,value,token})=>{
      const expected=tokens[token], suggestion='var('+token+')';
      const matches=value===suggestion||value===expected||(expected.startsWith('#')&&expected===value.toLowerCase());
      return {property,token,expected,matches,...(matches?{}:{suggestion})};
    }));
  });
  return server;
}

export default {
  async fetch(request:Request, env:{OPENAI_APPS_CHALLENGE?:string}={}){
    if(request.method==='GET' && new URL(request.url).pathname==='/.well-known/openai-apps-challenge' && env.OPENAI_APPS_CHALLENGE){
      return new Response(env.OPENAI_APPS_CHALLENGE,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    }
    if(new URL(request.url).pathname!=='/mcp')return new Response('EMF Design 1.1.0 · POST /mcp',{status:404});
    if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
    const origin=request.headers.get('origin');
    if(origin && !['https://chatgpt.com','https://platform.openai.com',new URL(request.url).origin].includes(origin)) return new Response(null,{status:403});
    const server=createServer();
    const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true,maxRequestBodySize:16384});
    await server.connect(transport);
    try{return await transport.handleRequest(request);}
    finally{await server.close();}
  }
};
