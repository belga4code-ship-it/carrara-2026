const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm'),assert=require('node:assert/strict');
const moduleValue={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/catalog-export-name.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:moduleValue.exports,Intl,Date});
const {catalogExportFilename}=moduleValue.exports;
const name=catalogExportFilename({branch:'عين زارا',title:'الرخام',theme:'black',at:new Date('2026-12-13T23:30:00Z')});assert.equal(name,'قرارة — عين زارا — الرخام — أسود — 2026-12-14.pdf');
const safe=catalogExportFilename({branch:'فرع / اختبار',title:'رخام: "أبيض"?*',theme:'white',at:new Date('2026-12-14T10:00:00Z')});assert.ok(!/[<>:"/\\|?*\x00-\x1f]/.test(safe));assert.ok(safe.endsWith('.pdf'));assert.ok(catalogExportFilename({title:'الخامات',theme:'white'}).includes('جميع الفروع'));
console.log('PASS: branch/collection/theme filename, Tripoli date rollover, safe filename characters, general catalog fallback');
