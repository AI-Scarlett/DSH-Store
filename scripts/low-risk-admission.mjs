import { createHash } from 'node:crypto'
import { readFileSync, lstatSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { dshVersionCompatibility } from '../src/catalog.mjs'

const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex')
const sha = /^[a-f0-9]{40}$/
const digest = /^[a-f0-9]{64}$/
const fields = ['schemaVersion','type','repositoryUrl','commit','packageName','version','entryIds','binding','sourceDigest','releases','compatible','planId']

// A proposal has no authority until independently reviewed, merged and replayed.
export function assessLowRisk({ candidate, entry, analysis, probe, releases }) {
  if (candidate.route !== 'direct-review' || !['discovered','reviewing'].includes(candidate.status) ||
      candidate.latestCommit !== entry.commit || candidate.repositoryUrl !== entry.repositoryUrl ||
      entry.commit !== probe.commit || entry.repositoryUrl !== probe.repository || !sha.test(entry.commit)) return { reason: 'identity-mismatch' }
  if (!Array.isArray(releases) || releases.length !== 3 || new Set(releases).size !== 3 ||
      probe.mode !== 'dump-config-dry-run' || probe.results?.length !== 3 || !releases.every(version =>
        probe.results.some(r => r.version === version && r.method === 'config-composition' && r.status === 'unknown'))) return { reason: 'incomplete-composition' }
  const a = entry.admission
  if (entry.status !== 'approved' || a?.state !== 'source-verified' || a.sourceContract !== 'verified' ||
      a.coverage !== 'complete' || a.capabilities !== 'low-risk-static' || !digest.test(a.binding) || !digest.test(analysis.sourceDigest) ||
      analysis.approved !== true || analysis.scanComplete !== true || analysis.securityScan?.complete !== true ||
      analysis.securityScan.findingsTruncated !== false || analysis.securityScan.findings?.length !== 0 || analysis.reasons?.length !== 0 ||
      !['files','network','commands','credentials','protectedDsh','nativeOrExecutableArtifacts'].every(k => analysis.signals?.[k] === false) ||
      Object.values(analysis.reviewSignals ?? {}).some(Boolean) || analysis.dependencies?.length !== 0 ||
      entry.risk?.installScripts?.length !== 0 || entry.configOverrides?.length || entry.manifestPath !== 'package.json' || entry.installPath) return { reason: 'specialist-review' }
  const c = entry.compatibility
  const compatible = releases.filter(v => c?.dshReleases?.[v] === 'compatible' && dshVersionCompatibility(c.dsh,v) === 'compatible' &&
    ['install','start','uninstall'].every(op => c.dshOperations?.[v]?.[op] === 'passed'))
  if (!compatible.length) return { reason: 'missing-exact-lifecycle-evidence', required: releases }
  const proposal = {schemaVersion:1,type:'low-risk-fixed-source',repositoryUrl:entry.repositoryUrl,commit:entry.commit,
    packageName:entry.packageName,version:entry.version,entryIds:entry.entryIds,binding:a.binding,sourceDigest:analysis.sourceDigest,
    releases,compatible}
  return {reason:'awaiting-independent-review',proposal:{...proposal,planId:hash(proposal)}}
}

export function readPlan(id, root = 'registry/low-risk') {
  if (typeof id !== 'string' || !digest.test(id)) throw Error('Invalid low-risk plan ID')
  const path = `${root}/${id}.json`
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.size > 16384 || lstatSync(root).isSymbolicLink()) throw Error('Invalid plan file')
  const plan = JSON.parse(readFileSync(path,'utf8'))
  const {planId,...payload} = plan
  if (planId !== id || hash(payload) !== id || JSON.stringify(Object.keys(plan)) !== JSON.stringify(fields) ||
      plan.type !== 'low-risk-fixed-source' || plan.schemaVersion !== 1 || !sha.test(plan.commit) ||
      !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(plan.repositoryUrl)) throw Error('Invalid low-risk plan binding')
  return plan
}

export function verifyReview({pr, reviews, files, commit, path}) {
  if (!pr?.merged_at || pr.base?.ref !== 'main' || pr.base.repo?.full_name !== 'AI-Scarlett/DSH-Store' ||
      pr.merge_commit_sha !== commit || pr.changed_files !== 1 || files.length !== 1 || files[0].filename !== path || files[0].status !== 'added' ||
      !Number.isSafeInteger(pr.user?.id) || !sha.test(pr.head?.sha) || !reviews.length || reviews.length >= 100) throw Error('Missing dedicated merged plan PR')
  const latest = new Map()
  for (const review of reviews) {
    if (review.commit_id !== pr.head.sha || review.user?.type !== 'User' || !Number.isSafeInteger(review.user.id) || review.user.id === pr.user.id ||
        !['OWNER','MEMBER','COLLABORATOR'].includes(review.author_association) || !['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(review.state) ||
        !(Date.parse(review.submitted_at) <= Date.parse(pr.merged_at))) continue
    latest.set(review.user.id,review.state)
  }
  if (![...latest.values()].includes('APPROVED') || [...latest.values()].includes('CHANGES_REQUESTED')) throw Error('Missing independent approval on final plan revision')
}

export function verifyPlanOnMain(id) {
  const plan = readPlan(id)
  const path = `registry/low-risk/${id}.json`
  const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim()
  const commit = git('log','-1','--format=%H','--',path)
  if (!sha.test(commit) || git('rev-parse','HEAD') !== git('rev-parse','origin/main')) throw Error('Stale main authority')
  const api = suffix => JSON.parse(execFileSync('gh',['api',`repos/AI-Scarlett/DSH-Store/${suffix}`],{encoding:'utf8',maxBuffer:4*1024*1024}))
  const prs = api(`commits/${commit}/pulls`).filter(p=>p.merge_commit_sha===commit && p.base.ref==='main')
  if (prs.length !== 1 || !Number.isSafeInteger(prs[0].number)) throw Error('Missing unique plan PR')
  const ref = `pulls/${prs[0].number}`
  const pr = api(ref)
  const files = api(`${ref}/files`)
  verifyReview({pr,reviews:api(`${ref}/reviews?per_page=100`),files,commit,path})
  if (git('rev-parse',`HEAD:${path}`) !== files[0].sha) throw Error('Plan bytes differ from reviewed PR')
  return plan
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = verifyPlanOnMain(process.env.PLAN_ID)
  if (plan.repositoryUrl !== `https://github.com/${process.env.REPOSITORY}` || plan.commit !== process.env.COMMIT) throw Error('Wrong plan target')
  console.log(`Verified independent review: ${plan.planId}`)
}
