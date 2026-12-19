import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './dist/index.js';
const endpoint = process.env.EMF_URL;
const send = async (method,params={})=>{
  const request=new Request(endpoint??'https://local.test/mcp',{method:'POST',
    headers:{'content-type':'application/json',accept:'application/json, text/event-stream'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const res=await (endpoint?fetch(request):worker.fetch(request));
  assert.equal(res.status,200);
  return (await res.json()).result;
};
const call=(name,args)=>send('tools/call',{name,arguments:args});
const data=async(name,args)=>JSON.parse((await call(name,args)).content[0].text);
test('initialization and read-only discovery',async()=>{
  const init=await send('initialize',{protocolVersion:'2025-11-25',clientInfo:{name:'emf-check',version:'1'},capabilities:{}});
  assert.equal(init.serverInfo.version,'1.1.0');
  const {tools}=await send('tools/list');
  assert.equal(tools.length,3);
  for(const t of tools) assert.deepEqual(t.annotations,{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true});
});
test('exact tokens and groups',async()=>{
  assert.equal((await data('get_design_tokens',{name:'--emf-radius-table'}))['--emf-radius-table'],'16px');
  assert.equal(Object.keys(await data('get_design_tokens',{group:'spacing'})).length,2);
  assert.equal(Object.keys(await data('get_design_tokens',{})).length,31);
});
test('patterns',async()=>{
  for(const component of ['table','form','dialog','navigation']) assert.ok((await data('get_component_patterns',{component})).guidance.length);
});
test('mismatches and exact matches',async()=>{
  const check=value=>data('validate_ui_styles',{styles:[{property:'border-radius',value,token:'--emf-radius-table'}]});
  assert.equal((await check('12px'))[0].suggestion,'var(--emf-radius-table)');
  for(const v of ['16px','var(--emf-radius-table)'])assert.equal((await check(v))[0].matches,true);
});
test('invalid inputs and unsupported actions',async()=>{
  for(const [name,args] of [['get_design_tokens',{name:'--emf-unknown'}],['get_component_patterns',{component:'password'}],['validate_ui_styles',{styles:[]}],['validate_ui_styles',{styles:[{property:'color',value:'url(external)',token:'--emf-color-primary'}]}],['validate_ui_styles',{styles:[{property:'color',value:'16px',token:'--emf-radius-table'}]}],['update_theme',{}]])assert.equal((await call(name,args)).isError,true);
});

test('MCP SDK client negotiates and executes review cases', async()=>{
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {StreamableHTTPClientTransport}=await import('@modelcontextprotocol/sdk/client/streamableHttp.js');
  const client=new Client({name:'emf-review',version:'1.1.0'});
  const transport=new StreamableHTTPClientTransport(new URL(endpoint??'https://local.test/mcp'),
    endpoint?{}:{fetch:(url,options)=>worker.fetch(new Request(url,options))});
  try{
    await client.connect(transport);
    const invoke=async(name,args)=>{
      const result=await client.callTool({name,arguments:args});
      assert.ok(!result.isError);
      return JSON.parse(result.content[0].text);
    };
    assert.equal((await invoke('get_design_tokens',{name:'--emf-radius-table'}))['--emf-radius-table'],'16px');
    assert.deepEqual(await invoke('get_design_tokens',{group:'spacing'}),{'--emf-spacing-unit':'8px','--emf-form-item-margin-bottom':'14px'});
    assert.match((await invoke('get_component_patterns',{component:'dialog'})).guidance,/restore focus/);
    const radius={property:'border-radius',value:'12px',token:'--emf-radius-table'};
    const mixed=await invoke('validate_ui_styles',{styles:[radius,{property:'color',value:'#006196',token:'--emf-color-primary'}]});
    assert.deepEqual(mixed.map(s=>s.matches),[false,true]);
    const table=await invoke('get_component_patterns',{component:'table'});
    assert.ok(table.tokens.includes(radius.token));
    assert.ok((await invoke('validate_ui_styles',{styles:[{...radius,value:mixed[0].suggestion}]}))[0].matches);
  }finally{await client.close();}
});

test('public ownership challenge requires the exact path and configured value',async()=>{
  const url='https://local.test/.well-known/openai-apps-challenge';
  const env={OPENAI_APPS_CHALLENGE:'test-value'};
  const res=await worker.fetch(new Request(url),env);
  assert.equal(res.status,200);
  assert.match(res.headers.get('content-type'),/^text\/plain/);
  assert.equal(await res.text(),env.OPENAI_APPS_CHALLENGE);
  assert.equal((await worker.fetch(new Request(url))).status,404);
  assert.equal((await worker.fetch(new Request(url+'/extra'),env)).status,404);
});
