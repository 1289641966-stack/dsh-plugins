import { sync } from './catalog.mjs'
sync(import.meta.dirname, { check: process.argv.includes('--check'), modules: false })
