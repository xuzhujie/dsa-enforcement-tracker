import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {cases,formatFine,fineDecisionDate} from '../src/data/cases'
import {getDashboardMetrics} from '../src/data/dashboardMetrics'
import {createRegistryPayload,validateRegistry} from '../src/data/registry'
import {exportCsv,exportJson,searchCases} from '../src/data/exports'

const oldIds=['ec-tiktok-2025-2026-07-24-1','ec-tiktok-2025-2025-10-24-2','ec-tiktok-2025-2024-02-17-3','ec-aliexpress-2024-2026-07-20-1','ec-aliexpress-2024-2025-06-18-2','ec-aliexpress-2024-2024-03-14-3']
test('real TikTok decision adds one penalty to the existing matter, plus AliExpress plan only',()=>{
 const r=createRegistryPayload(), m=getDashboardMetrics(r.enforcement_cases)
 assert.equal(r.enforcement_cases.length,10)
 assert.equal(r.case_events.length,27)
 assert.equal(r.fines.length,4)
 assert.equal(m.decisionCount,4);assert.equal(m.fineTotal,2780)
 assert.equal(r.fines.reduce((a,x)=>a+x.amount_eur_millions,0),2780)
 assert.equal(r.fines.find(x=>x.case_id==='ec-tiktok-2025')?.amount_eur_millions,1910)
 assert.equal(r.fines.find(x=>x.case_id==='ec-tiktok-2025')?.decision_date,'2026-12-17')
 assert.equal(r.fines.find(x=>x.case_id==='ec-aliexpress-2024')?.decision_date,'2026-07-20')
 assert.equal(r.fines.find(x=>x.case_id==='ec-temu-2024')?.decision_date,'2026-05-28')
 assert.equal(r.case_events.find(x=>x.event_id==='ec-tiktok-2025-2024-02-17-3')?.kind,'proceeding')
 assert.equal(r.case_events.find(x=>x.event_id==='ec-tiktok-2025-2024-02-17-3')?.date,'2024-02-19')
 assert.ok(oldIds.every(id=>r.case_events.some(x=>x.event_id===id)))
 assert.deepEqual(validateRegistry(r),[])
 const filtered=searchCases(r.enforcement_cases,'ec-tiktok-2025')
 assert.equal(filtered.length,1)
 assert.equal(getDashboardMetrics(filtered).fineTotal,1910)
 assert.equal(JSON.parse(exportJson(filtered,'en')).cases[0].fine,1910)
 assert.match(exportCsv(filtered,'en'),/"1910"/)
 assert.equal(formatFine(1910,'en'),'€1.91bn')
})
test('event ids remain stable after order, title and date modifications; rerun no extra records',()=>{
 const r=createRegistryPayload(), reordered=cases.map(c=>({...c,events:[...c.events].reverse().map(e=>({...e,label:{...e.label,en:e.label.en+' (test)'},date:'2026-12-25'}))}))
 const changed=createRegistryPayload(reordered)
 assert.deepEqual(changed.case_events.map(e=>e.event_id).sort(),r.case_events.map(e=>e.event_id).sort())
 const repeat=createRegistryPayload()
 assert.deepEqual({...repeat,generated_at:''},{...r,generated_at:''})
})
test('decision year is immutable when the case receives later remediation',()=>{
 const a=cases.find(c=>c.case_id==='ec-aliexpress-2024')!
 assert.equal(fineDecisionDate(a),'2026-07-20')
 const m=getDashboardMetrics([{...a,latestDate:'2027-09-04',latest_date:'2027-09-04'}])
 assert.equal(m.finesByYear[0]?.year,'2026')
 assert.equal(m.finesByYear[0]?.fine,550)
})
