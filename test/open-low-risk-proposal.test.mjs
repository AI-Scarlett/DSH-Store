import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openProposal, proposalFor } from '../scripts/open-low-risk-proposal.mjs'

const base='1'.repeat(40), oid='2'.repeat(40), run='12345'
const plan={schemaVersion:1,type:'low-risk-fixed-source',repositoryUrl:'https://github.com/team/package',commit:'3'.repeat(40),packageName:'demo',version:'1.0.0',entryIds:['demo'],binding:'a'.repeat(64),sourceDigest:'b'.repeat(64),releases:['1.0.0','1.1.0','1.2.0'],compatible:['1.1.0']}
plan.planId=createHash('sha256').update(JSON.stringify(plan)).digest('hex')
const path=`registry/low-risk/${plan.planId}.json`
function fixture(override={}) {
  const writes=[]
  const api=async(key,input)=>{
    if(input) writes.push([key,input])
    if(Object.hasOwn(override,key))return override[key]()
    if(key==='/commits/main')return {sha:base}
    if(key.startsWith('/pulls?')||key.startsWith('/git/matching-refs'))return []
    if(key==='/graphql')return {data:{createCommitOnBranch:{commit:{oid}}}}
    if(key===`/commits/${oid}`)return {parents:[{sha:base}],commit:{verification:{verified:true}},files:[{filename:path,status:'added'}]}
    if(key==='/pulls')return {number:31,head:{sha:oid}}
  }
  return {writes,send:()=>openProposal({plan,base,run,api})}
}
test('reviewing candidate and exact result are required; missing and elevated results do not open PRs',t=>{
  const root=mkdtempSync(join(tmpdir(),'proposal-'));t.after(()=>rmSync(root,{recursive:true,force:true}))
  writeFileSync(join(root,plan.planId+'.json'),JSON.stringify(plan))
  const decision={lowRisk:{reason:'awaiting-independent-review',proposal:plan},staticReview:{state:'source-verified',sourceDigest:plan.sourceDigest,binding:plan.binding},repository:plan.repositoryUrl,commit:plan.commit,latestDshReleases:plan.releases}
  const queue={entries:[{repositoryUrl:plan.repositoryUrl,latestCommit:plan.commit,status:'reviewing',route:'direct-review'}]}
  const check=()=>proposalFor(decision,root,queue,{entries:[]})
  assert.deepEqual(check(),plan);assert.equal(proposalFor({lowRisk:{reason:'missing-exact-lifecycle-evidence'}}),null)
  decision.staticReview.state='reviewed';assert.throws(check);decision.staticReview.state='source-verified';queue.entries[0].status='rejected';assert.throws(check)
})
test('signed one-file proposal only, no approval or merge, explicitly starts CI',async()=>{
  const f=fixture();assert.match(await f.send(),/pull\/31/);assert.deepEqual(f.writes.map(x=>x[0]),['/git/refs','/graphql','/pulls','/actions/workflows/registry.yml/dispatches'])
  const input=f.writes[1][1].variables.input;assert.equal(input.expectedHeadOid,base);assert.deepEqual(input.fileChanges,{additions:[{path,contents:Buffer.from(JSON.stringify(plan,null,2)+'\n').toString('base64')}]})
})
test('closed requests, orphan branches, base drift and ambiguous writes fail closed',async()=>{
  const prior=fixture({[`/pulls?state=all&head=AI-Scarlett:scout%2Fplan-${plan.planId}`]:()=>[{}]});assert.match(await prior.send(),/already/);assert.equal(prior.writes.length,0)
  for(const override of [{'/commits/main':()=>({sha:oid})},{[`/git/matching-refs/heads/scout/plan-${plan.planId}`]:()=>[{}]}]){const f=fixture(override);await assert.rejects(f.send());assert.equal(f.writes.length,0)}
  const timeout=fixture({'/pulls':()=>{throw Error('timeout')}});await assert.rejects(timeout.send());assert.equal(timeout.writes.length,3)
})
