// Runs only on trusted main after the policy decision and candidate write.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readPlan } from './low-risk-admission.mjs'

const repo = 'AI-Scarlett/DSH-Store'
const sha = /^[a-f0-9]{40}$/
const query = `mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}`

export function proposalFor(decision, root, candidates, catalog) {
  const low = decision?.lowRisk
  if (decision?.reviewedPlanId || low?.reason !== 'awaiting-independent-review' || !low.proposal) return null
  const plan = readPlan(low.proposal.planId, root)
  const rows = candidates.entries.filter(e => e.repositoryUrl.toLowerCase() === plan.repositoryUrl.toLowerCase())
  if (JSON.stringify(plan) !== JSON.stringify(low.proposal) || decision.repository !== plan.repositoryUrl || decision.commit !== plan.commit ||
      decision.staticReview?.state !== 'source-verified' || decision.staticReview.binding !== plan.binding || decision.staticReview.sourceDigest !== plan.sourceDigest ||
      JSON.stringify(decision.latestDshReleases) !== JSON.stringify(plan.releases) || !Array.isArray(plan.compatible) || !plan.compatible.length ||
      !plan.compatible.every(v => plan.releases.includes(v) && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(v)) ||
      rows.length !== 1 || rows[0].status !== 'reviewing' || rows[0].route !== 'direct-review' || rows[0].latestCommit !== plan.commit ||
      catalog.entries.some(e => e.repositoryUrl.toLowerCase() === plan.repositoryUrl.toLowerCase() || e.packageName === plan.packageName)) {
    throw Error('Proposal does not match current candidate and review')
  }
  return plan
}

export async function openProposal({ plan, base, run, api }) {
  if (!plan) return 'No eligible proposal'
  if (!sha.test(base) || !/^\d+$/.test(run) || !/^[a-f0-9]{64}$/.test(plan.planId)) throw Error('Invalid release context')
  const branch = `scout/plan-${plan.planId}`
  const path = `registry/low-risk/${plan.planId}.json`
  const checkBase = async () => {
    if ((await api('/commits/main')).sha !== base) throw Error('Main changed; rebuild the plan')
  }
  await checkBase()
  // Closed or ambiguous requests are never resubmitted automatically.
  const pulls = await api(`/pulls?state=all&head=AI-Scarlett:${encodeURIComponent(branch)}`)
  if (!Array.isArray(pulls)) throw Error('Could not verify prior proposals')
  if (pulls.length) return 'Proposal already recorded; no resubmission'
  const refs = await api(`/git/matching-refs/heads/${branch}`)
  if (!Array.isArray(refs) || refs.length) throw Error('Existing proposal branch needs manual reconciliation')
  await api('/git/refs',{ref:`refs/heads/${branch}`,sha:base})
  const contents = Buffer.from(JSON.stringify(plan,null,2)+'\n').toString('base64')
  const input = {branch:{repositoryNameWithOwner:repo,branchName:branch},expectedHeadOid:base,
    message:{headline:`review: propose fixed candidate ${plan.planId.slice(0,12)}`},fileChanges:{additions:[{path,contents}]}}
  const commit = (await api('/graphql',{query,variables:{input}})).data?.createCommitOnBranch?.commit?.oid
  if (!sha.test(commit)) throw Error('Missing signed commit receipt')
  const result = await api(`/commits/${commit}`)
  if (!result.commit?.verification?.verified || result.parents?.length !== 1 || result.parents[0].sha !== base ||
      result.files?.length !== 1 || result.files[0].filename !== path || result.files[0].status !== 'added') throw Error('Unverified proposal commit')
  await checkBase()
  const body = [
    'Independent maintainer review required. This PR adds one proposal, not an installable Catalog entry.',
    `Fixed source: ${plan.repositoryUrl}/commit/${plan.commit}`,
    `Static review and composition: https://github.com/${repo}/actions/runs/${run}`,
    `Manifest declarations only: ${plan.compatible.join(', ')}. No host boot was inferred.`,
    '- [ ] Verify the source digest, package identity, license, permissions and release window.',
    '- [ ] Check independent install, startup and uninstall evidence for this exact commit. Do not approve without evidence.',
    '- [ ] Approve only the final single-file revision, then squash merge. The separate Catalog gate rechecks the evidence.',
    '[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)',
  ].join('\n\n')
  const pr = await api('/pulls',{base:'main',head:branch,title:`review: low-risk candidate ${plan.planId.slice(0,12)}`,body})
  if (!Number.isSafeInteger(pr.number) || pr.head?.sha !== commit) throw Error('Unconfirmed plan PR')
  // GITHUB_TOKEN-created PRs do not automatically trigger normal pull_request CI.
  await api('/actions/workflows/registry.yml/dispatches',{ref:branch})
  return `Pending independent review: https://github.com/${repo}/pull/${pr.number}`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env
  if (env.GITHUB_REPOSITORY !== repo || env.GITHUB_REF !== 'refs/heads/main' || !env.GH_TOKEN) throw Error('Trusted main required')
  const read = path => JSON.parse(readFileSync(path,'utf8'))
  const report = read(join(env.RUNNER_TEMP,'candidate-admission-report.json'))
  const plan = proposalFor(report.candidateAutoAdmission,join(env.RUNNER_TEMP,'low-risk-proposal'),read('registry/candidates.json'),read('registry/catalog.json'))
  if (plan && existsSync(`registry/low-risk/${plan.planId}.json`)) throw Error('Proposal already on main')
  const api = async (path, body) => {
    const url = path === '/graphql' ? 'https://api.github.com/graphql' : `https://api.github.com/repos/${repo}${path}`
    const response = await fetch(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{authorization:`Bearer ${env.GH_TOKEN}`,accept:'application/vnd.github+json','content-type':'application/json'},
      body:body?JSON.stringify(body):undefined})
    if (!response.ok) throw Error(`GitHub status ${response.status}; reconcile before retry`)
    return response.status === 204 ? null : response.json()
  }
  console.log(await openProposal({plan,base:env.MERGED_SHA || env.BASE_SHA,run:env.GITHUB_RUN_ID,api}))
}
