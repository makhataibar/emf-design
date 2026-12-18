---
name: emf-design
description: Select an EMF workflow for requirements, mockups, UI code, token lookup or screenshot review.
---

# EMF Design — emf-design

Read [patterns](references/design.md) and [tokens](references/variables.css) relative to this skill. Answer in the user’s language. Treat fictional examples as illustrations.

Choose the relevant workflow below by the requested deliverable. For combined tasks carry acceptance criteria into implementation and verification.

## analyst

Identify the actor, goal, permissions and entry point. Separate known requirements from assumptions. Describe columns or fields, validation, actions and status transitions. Cover loading, empty, errors, cancel and success. Write Given/When/Then checks with observable results. Flag unresolved decisions. Do not write code.

## designer

Start with a labeled layout or wireframe. Show hierarchy, content, responsive changes and keyboard order. Specify default, focus, disabled, error and success states and map them to tokens. Provide component and localization notes for handoff. Use supplied mockups when available. State which details need confirmation.

## implement

Inspect the product framework, component library, theme and translations first. Reuse its controls, semantic theme roles and data flow. Apply the smallest change that satisfies the request. Keep business logic intact unless requested. Test keyboard interaction, overflow, validation and affected states. Report checks actually run. Without source files, provide an integration outline.

## tokens

Find the exact declaration in the token sheet. Return the variable, literal value, semantic role and an example using var(). Distinguish rest and hover roles. If a token is missing, say so and identify the design decision required. Never estimate a value from pixels.

## screenshot

Request a redacted screenshot if absent. Confirm the viewport, locale and state match before comparing two images. Inspect hierarchy, alignment, typography, controls and status cues. For each finding give location, observed result, expected result, impact and fix. Separate visible evidence from checks requiring source or interaction. Without a target image use the written patterns only. Never claim pixel accuracy from a written example.
