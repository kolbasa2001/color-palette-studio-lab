import {stripTypeScriptTypes} from 'node:module'
import {readFileSync as read, writeFileSync} from 'node:fs'
const parts=['color.ts','generator.ts','buttons.ts','workspace.ts'].map(file=>stripTypeScriptTypes(read(file,'utf8')).replace(/^import .*$/gm,'').replace(/^export /gm,''))
const bundle=[...parts,...['icons.js','studio.js','editor.js','examples.js','actions.js'].map(file=>read(file,'utf8'))].join('\n')
new Function(bundle)
writeFileSync('index.html',read('studio.html','utf8').replace('/*STYLE*/',()=>read('studio.css','utf8')).replace('/*BUNDLE*/',()=>bundle))
