// Registers the resolver that lets the backend import the frontend's shared
// TypeScript modules (catalogue, pricing, validation) directly — one source of
// truth for prices and rules. Loaded via `node --import ./src/config/register.mjs`.
import { register } from 'node:module'

register('./ts-hooks.mjs', import.meta.url)
