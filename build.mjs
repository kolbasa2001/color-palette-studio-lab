import {stripTypeScriptTypes} from 'node:module'
import {readFileSync as read, writeFileSync} from 'node:fs'
const parts=['color.ts','generator.ts','buttons.ts'].map(file=>stripTypeScriptTypes(read(file,'utf8')).replace(/^import .*$/gm,'').replace(/^export /gm,''))
const bundle=[...parts,read('ui.js','utf8')].join('\n')
new Function(bundle)
writeFileSync('index.html',read('template.html','utf8').replace('/*BUNDLE*/',()=>bundle))
