import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assessLowRisk, readPlan, verifyReview } from '../scripts/low-risk-admission.mjs'

function fixture() {
  const releases = ['0.4.0-rc.1','0.4.0-rc.2','0.4.1-alpha.1']
  const repositoryUrl = 'https://github.com/example/dsh-demo', commit = 'a'.repeat(40)
  const candidate = {repositoryUrl, latestCommit:commit,route:'direct-review',status:'reviewing'}
  const probe = {repository:repositoryUrl,commit,mode:'dump-config-dry-run',results:releases.map(version=>({version,method:'config-composition',status:'unknown'}))}
  const entry = {repositoryUrl,commit,packageName:'dsh-demo',entryIds:['dsh-demo'],version:'1.2.3',manifestPath:'package.json',status:'approved',risk:{installScripts:[]},
    admission:{state:'source-verified',sourceContract:'verified',coverage:'complete',capabilities:'low-risk-static',binding:'b'.repeat(64)},
    compatibility:{dsh:releases[1],dshReleases:{[releases[1]]:'compatible'},dshOperations:{[releases[1]]:{install:'passed',start:'passed',uninstall:'passed'}}}}
  const analysis = {approved:true,scanComplete:true,sourceDigest:'c'.repeat(64),securityScan:{complete:true,findings:[],findingsTruncated:false},reasons:[],dependencies:[],
    signals:{files:false,network:false,commands:false,credentials:false,protectedDsh:false,nativeOrExecutableArtifacts:false},reviewSignals:{dynamicModuleLoading:false,toolViewExtension:false}}
  return {candidate,probe,entry,analysis,releases}
}

test('static and exact lifecycle evidence produce a proposal only; altered bytes and paths fail', t=>{
  const root = mkdtempSync(join(tmpdir(),'scout-plan-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const input = fixture(), outcome = assessLowRisk(input)
  assert.equal(outcome.reason,'awaiting-independent-review')
  const plan=outcome.proposal, path=join(root,plan.planId+'.json')
  writeFileSync(path,JSON.stringify(plan));assert.deepEqual(readPlan(plan.planId,root),plan)
  writeFileSync(path,JSON.stringify({...plan,commit:'0'.repeat(40)}));assert.throws(()=>readPlan(plan.planId,root))
  assert.throws(()=>readPlan('../bad',root))
  input.analysis.sourceDigest='e'.repeat(64);assert.notEqual(assessLowRisk(input).proposal.planId,plan.planId)
})

test('unknown, incomplete, elevated and changed sources cannot promote',()=>{
  for (const mutate of [x=>x.entry.compatibility.dshReleases={},x=>x.entry.compatibility.dshOperations={},x=>x.entry.compatibility.dsh='0.2.0',
    x=>x.candidate.status='rejected',x=>x.candidate.latestCommit='d'.repeat(40),x=>x.analysis.signals.files=true,x=>x.analysis.signals.network=null,
    x=>x.analysis.dependencies.push('other'),x=>x.entry.risk.installScripts.push('prepare'),x=>x.entry.admission.state='reviewed',
    x=>x.analysis.securityScan.findingsTruncated=true,x=>x.analysis.scanComplete=false,x=>x.probe.results.pop(),x=>x.probe.results[1].method='none',
    x=>x.probe.results[0].status='compatible',x=>x.probe.mode='host-boot',x=>x.releases.reverse() && x.releases.pop()]) {
    const x=fixture();mutate(x);assert.equal(assessLowRisk(x).proposal,undefined,String(mutate))
  }
})

test('dedicated merged PR requires independent approval of the final revision',()=>{
  const commit='b'.repeat(40),head='a'.repeat(40),path='registry/low-risk/plan.json'
  const context={commit,path,pr:{merge_commit_sha:commit,merged_at:'2026-12-31T00:00:00Z',user:{id:1},base:{ref:'main',repo:{full_name:'AI-Scarlett/DSH-Store'}},head:{sha:head},changed_files:1},
    files:[{filename:path,status:'added'}],reviews:[{commit_id:head,submitted_at:'2026-12-30T00:00:00Z',state:'APPROVED',user:{type:'User',id:2},author_association:'COLLABORATOR'}]}
  verifyReview(context)
  for(const mutate of [x=>x.pr.changed_files++,x=>x.reviews[0].user.id=1,x=>x.reviews[0].commit_id=commit,x=>x.reviews[0].author_association='NONE',
    x=>x.reviews[0].state='DISMISSED',x=>x.reviews[0].user.type='Bot',x=>x.reviews.push({...x.reviews[0],state:'CHANGES_REQUESTED'}),x=>x.files[0].status='modified']){
    const x=structuredClone(context);mutate(x);assert.throws(()=>verifyReview(x))
  }
})
