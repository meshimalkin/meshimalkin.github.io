import { statusOf, time } from './data.js';
import { availableLaterObservation, handoffFileLimit, needsLaterEvidence, ownerRequestKind, readHandoff, readOwnerRequest } from './handoff.js';
import { action, attr, badge, empty, escape, pair, selectOption } from './ui.js';
import { catalog } from './workspace.js';
import { demoVerificationForm, demoVerificationResult } from './windows.js';
import { compareObservations, conflictCheckScenarios, observationField, observationRecords, observationScenarios,
  ownerEvidenceOptions, sentObservation, supportsClarification } from './handoff-observations.js';

export const demoInboxMarkup = '<section class="demo-request-inbox" aria-label="Owner requests (demo)" data-demo-inbox><h4>Owner requests · Simulation</h4><p role="status">Loading requests…</p></section>';

export const investigationQueueMarkup = '<section class="investigation-queue" aria-label="Saved investigations" data-investigation-queue><p role="status">Loading investigations…</p></section>';

export function investigationUpdateMarkup(summary) {
  const { label, evidence, earlierEvidence, actor, nextStep, verification } = summary;
  return `<p class="queue-outcome ${evidence ? 'warning-text' : verification ? 'verified' : ''}">${escape(label)}</p>
    ${evidence ? `<p>${escape(evidence.summary)}</p><small>${observationSource(evidence)}</small>
      <p class="queue-earlier"><strong>Earlier owner evidence</strong> · ${escape(earlierEvidence.evidence)}</p>
      <small>${observationSource(earlierEvidence)}</small>` : ''}
    ${verification ? `<p>${escape(verification)}</p>` : ''}
    ${nextStep ? `<p class="queue-next"><strong>Next · ${escape(actor)}</strong><br>${escape(nextStep)}</p>` : ''}`;
}

export function demoNextLabel(next, owner) {
  if (next === 'owner') return `Next · ${owner}`;
  if (next === 'verification') return 'Next · Investigator verification';
  if (next === 'resolved') return 'Demo verified';
  if (next === 'clarified') return 'Clarification complete · Finding open';
  return 'Next · Investigator review';
}

export function handoffForms(finding, acceptsOwnerRequest = false, savedFindingId, demoInbox = false) {
  return `<div class="handoff-dialog">
    <p class="muted">Synthetic data · Local JSON file</p>
    ${savedFindingId ? action('resume-saved-clarification', `Resume saved ${escape(savedFindingId)}`, '', 'class="primary"') : ''}
    ${demoInbox ? demoInboxMarkup : ''}
    ${demoInbox && supportsClarification(finding) ? action('start-demo-clarification', 'Start clarification (demo)', finding.id, 'class="primary"') : ''}
    ${finding ? `<form data-form="export-handoff" data-id="${attr(finding.id)}">
      <h3>${escape(finding.id)} · ${escape(finding.title)}</h3>
      <label>Next step<textarea name="nextStep" rows="3" maxlength="1000" required placeholder="What should the receiving investigator do next?"></textarea></label>
      <button class="primary">Export handoff</button><p role="alert" data-handoff-error></p></form>` :
      '<p>Select a finding to export its evidence and current investigation.</p>'}
    <form data-form="import-handoff">${acceptsOwnerRequest ? '<p>Open an investigation handoff or a simulated owner request.</p>' : ''}
      <label>Handoff JSON file<input type="file" name="file" accept=".json,application/json" required></label>
      <div class="inline controls"><button>Open read-only</button>
      ${acceptsOwnerRequest ? '<button name="role" value="investigator">Reopen request as investigator</button>' : ''}</div>
      <p role="alert" data-handoff-error></p></form></div>`;
}

export function downloadHandoff(bundle, filename = `PRISM-${bundle.finding.id}-handoff.json`) {
  const file = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  if (file.size > handoffFileLimit) throw new Error('This handoff is too large. Close unneeded windows and try again.');
  const link = document.createElement('a');
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function openHandoffFile(file, data, acceptsOwnerRequest = false) {
  if (!file?.size || file.size > handoffFileLimit) throw new Error('Choose a nonempty PRISM handoff file under 768 KB.');
  const json = await file.text();
  if (acceptsOwnerRequest) {
    let bundle;
    try { bundle = JSON.parse(json); } catch { throw new Error('Choose a valid PRISM handoff or clarification request JSON file.'); }
    if (bundle?.kind === ownerRequestKind) return readOwnerRequest(bundle, data);
  }
  return readHandoff(json, data);
}

const observationValue = reading => {
  const field = observationField(reading.field);
  return reading.value ? field.on : field.off;
};
const observationLabel = reading => escape(observationField(reading.field).label);
const observationSource = reading => `Source · ${escape(reading.source)}<br>Observed · ${escape(time(reading.observedAt))}`;

function ownerReplyForm(request, compact = false, liveRequest = false, replySent = false, options = []) {
  if (!request.requestId) return '<p class="muted">Ask the investigator to export a new copy of this request to enable replies.</p>';
  return `<section class="conflict-guidance" aria-label="Reply as resource owner">
    <h4>Reply as resource owner</h4>
    ${replySent ? '<p role="status">Reply sent to investigator · Simulation</p>' : `<form data-form="export-owner-reply"${compact ? ' class="owner-reply-form"' : ''}>
      ${options.length ? `<label class="owner-evidence-picker">Attach existing evidence<select name="observation" data-owner-observation aria-label="Attach existing evidence">
        <option value="">Enter evidence manually</option>${options.map(item => selectOption(item.id, item.label)).join('')}</select></label>` : ''}
      <label>Clarification<textarea name="clarification" rows="2" maxlength="1000" required placeholder="Which policy applies, or what is still uncertain?"></textarea></label>
      <label>Evidence<textarea name="evidence" rows="2" maxlength="2000" required placeholder="What does the simulated evidence show?"></textarea></label>
      <label>Evidence source<input name="source" maxlength="200" required></label>
      <label>Evidence observation time (UTC)<input type="datetime-local" name="observedAt" required></label>
      <button class="primary">${liveRequest ? 'Send reply to investigator (demo)' : 'Export reply JSON (demo)'}</button><p role="alert" data-reply-error></p>
    </form>`}</section>`;
}

function clarificationReviewMarkup(finding, revision, plan, review, liveRequest, blockedByEvidence) {
  const findingStatus = statusOf(finding, revision);
  const entry = revision.cases[finding.id];
  const step = plan?.steps[entry?.completed ?? 0];
  if (review?.completed && !plan) return `<section class="owner-reply-item" aria-label="Clarification complete">
    <h6 tabindex="-1" data-clarification-focus>Clarification complete</h6>
    <p>Finding status · <strong>${escape(findingStatus)}</strong>. This fixture has no simulated verification for the finding.</p></section>`;
  if (review?.completed) return `<section class="owner-reply-item" aria-label="Simulated verification">
    <h6 tabindex="-1" data-clarification-focus>Clarification complete · Simulated verification</h6>
    <p>Finding status · <strong>${escape(findingStatus)}</strong></p>
    <p class="muted">${escape(plan.verification.criteria)}</p>
    ${demoVerificationResult(entry, plan)}
    ${step ? `<p>${entry?.completed ?? 0} of ${plan.steps.length} treatment steps recorded. Record each remaining step before verification.</p>
      <form data-form="clarification-treatment"><button class="primary">Record demo step · ${escape(step.title)}</button></form>` :
      entry.verification !== 'passed' ? demoVerificationForm(finding.id, 'clarification-verify',
        entry.verification === 'failed' ? (entry.snapshot?.[plan.verification.exposureKey] ? 'exposed' : 'unexpected') : 'expected') : ''}
  </section>`;
  return `<div class="owner-reply-item"><h6 tabindex="-1" data-clarification-focus>Still open</h6>
    <p>${review?.missing ? 'Clarification kept open. Missing information recorded.' :
      'The investigator still needs to review the explanation against the conflicting readings.'} Finding status · <strong>${escape(findingStatus)}</strong></p>
  </div>
  <div class="handoff-next owner-reply-item"><h6>Next step for the investigator</h6>
    <p>${blockedByEvidence ? 'Obtain a newer owner observation that explains the effective policy result before continuing to verification.' :
      'Compare the new evidence with the two conflicting readings.'} ${blockedByEvidence ? '' : plan ?
      'Decide whether it explains the discrepancy before proceeding to separate simulated verification.' :
      'Decide whether it explains the discrepancy or more evidence is needed.'}</p>
    ${findingStatus === 'open' ? `<form data-form="review-clarification">
      <label for="clarification-missing">What is still missing?</label>
      <textarea id="clarification-missing" name="missing" rows="2" maxlength="1000" required>${escape(review?.missing ?? '')}</textarea>
      <div class="inline controls">${blockedByEvidence ? '' : `<button name="decision" value="complete" formnovalidate class="primary">${plan ? 'Complete clarification and continue' : 'Complete clarification'}</button>`}
        <button name="decision" value="open">Keep clarification open</button>
        ${liveRequest ? '<button name="decision" value="follow-up">Request more evidence (demo)</button>' : ''}</div>
      <p role="alert" data-clarification-error></p>
    </form>` : ''}
  </div>`;
}

function caseHistoryMarkup(current, owner) {
  const entries = current.history.map(event => {
    const title = { reply: `${owner} replied`, 'follow-up': 'Investigator requested evidence', open: 'Investigator recorded missing information',
      complete: 'Investigator completed clarification', 'later-evidence': 'Later conflicting observation received', step: 'Investigator recorded treatment', verify: 'Investigator ran verification' }[event.kind];
    const body = event.reply ? `<p>${escape(event.reply.clarification)}</p><p>${escape(event.reply.evidence)}</p><small>${observationSource(event.reply)}</small>` :
      event.note ? `<p>${escape(event.note)}</p>` :
      event.kind === 'verify' ? `<p>${event.result === 'finding_resolved' ? 'Demo verification passed.' : 'Demo verification failed.'}</p>` : '';
    return `<li><strong>${escape(title)}</strong> <small>· ${escape(time(event.at))}</small>${body}</li>`;
  }).join('');
  return `<details class="case-history"><summary>Clarification history (${current.history.length})</summary>
    ${entries ? `<ol>${entries}</ol>` : '<p>No replies or decisions yet.</p>'}</details>`;
}

export function liveOwnerThreadMarkup(handoff, investigator) {
  const current = investigator.demoCase;
  const followUp = current.next === 'owner' && current.history.at(-1)?.kind === 'follow-up' ? current.history.at(-1) : null;
  return `<p class="context-tag">${escape(demoNextLabel(current.next, handoff.finding.owner))}</p>
    ${followUp ? `<section class="handoff-next" aria-label="Additional evidence requested"><h4>Additional evidence requested</h4><p>${escape(followUp.note)}</p></section>` : ''}
    ${ownerReplyForm(handoff.ownerRequest, true, true, current.next !== 'owner', ownerEvidenceOptions(handoff))}
    ${caseHistoryMarkup(current, handoff.finding.owner)}`;
}

export function ownerReplyMarkup(data, handoff, investigator) {
  const { ownerReply: reply, clarification, demoCase, lateObservation, revision = handoff.revision } = investigator;
  const waiting = demoCase?.next === 'owner';
  const history = demoCase ? caseHistoryMarkup(demoCase, handoff.finding.owner) : '';
  const next = demoCase ? `<p class="context-tag">${escape(demoNextLabel(demoCase.next, handoff.finding.owner))}</p>` : '';
  if (!reply) return investigator.liveRequest
    ? `<p>Request sent to ${escape(handoff.finding.owner)} · Awaiting owner reply</p>${next}${history}`
    : '<p>Awaiting owner reply</p>';
  const heading = '<h5 tabindex="-1" data-owner-reply-heading>Owner reply received · Simulation</h5>';
  const returnButton = investigator.spatial === false ? action('handoff-saved-view', 'Return to investigation record') :
    action('close-dialog', 'Return to investigation canvas');
  const laterEvidence = lateObservation ? `<section class="owner-reply-item evidence" aria-label="Later conflicting evidence">
    <h6>Later conflicting evidence</h6><p>${escape(lateObservation.summary)}</p><small>${observationSource(lateObservation)}</small>
    ${needsLaterEvidence(investigator) ? '<p>The earlier owner evidence is still attached. Clarification remains open pending newer evidence.</p>' : ''}</section>` :
    !waiting && availableLaterObservation(investigator) ? `<form data-form="record-later-evidence" class="owner-reply-item">
      <button>Receive later observation (demo)</button><p role="alert" data-clarification-error></p></form>` : '';
  return `${investigator.spatial === false ? heading : `<div class="owner-reply-header">${heading}${returnButton}</div>`}
    <div class="owner-reply-item"><h6>What ${escape(handoff.finding.owner)} clarified</h6><p>${escape(reply.clarification)}</p></div>
    <div class="owner-reply-item evidence"><h6>New evidence</h6><p>${escape(reply.evidence)}</p><small>${observationSource(reply)}</small></div>
    ${laterEvidence}
    ${next}
    ${waiting ? `<div class="handoff-next"><h6 tabindex="-1" data-clarification-focus>Awaiting additional evidence</h6><p>${escape(clarification?.missing ?? '')}</p></div>` :
      clarificationReviewMarkup(handoff.finding, revision, data.treatmentByFinding.get(handoff.finding.id), clarification, investigator.liveRequest, needsLaterEvidence(investigator))}
    ${history}
    ${investigator.spatial === false ? `<div class="inline controls">${returnButton}</div>` : ''}`;
}

export function ownerReturnMarkup(data, handoff, investigator) {
  if (!investigator?.outgoingRequest?.requestId) return '';
  const attachOnSelection = investigator.spatial !== false;
  return `<section class="conflict-guidance owner-return" aria-label="Owner clarification">
    <h4 tabindex="-1">Owner clarification</h4><div data-owner-reply>${ownerReplyMarkup(data, handoff, investigator)}</div>
    ${investigator.liveRequest ? `<p role="status" class="muted" data-live-reply-status>${escape(investigator.replyStreamStatus ?? '')}</p>` :
      `<details data-owner-reply-import ${investigator.ownerReply ? '' : 'open'}><summary>Import reply JSON</summary>
    <form data-form="import-owner-reply"><label>Owner reply JSON file<input type="file" name="file" accept=".json,application/json"
      ${attachOnSelection ? 'data-auto-attach-reply' : ''} required></label>
      ${attachOnSelection ? '' : '<button class="primary">Attach owner reply</button>'}<p data-reply-message aria-live="polite"></p>
    </form></details>`}</section>`;
}

export function conflictCheckResultMarkup(result, canRequest = false, demoInbox = false) {
  if (!result) return '';
  const { agrees, observations } = result;
  const topic = observationField(observations[0].field).label;
  const description = agrees ? `The simulated readings agree on ${topic.toLowerCase()} for this snapshot. The finding status is unchanged.` :
    `${topic} ${topic === 'Public access' ? 'is' : 'are'} still unresolved. Ask the resource owner to confirm which policy applies. The finding status is unchanged.`;
  return `<p class="observation-state" data-observation-state="${agrees ? 'agreed' : 'conflicting'}"><strong>${agrees ? 'Results agree' : 'Results still conflict'}</strong><br>${escape(description)}</p>
    <div class="observation-panels">${observations.map(reading => `<div class="evidence">
      <p>${escape(reading.source)} · <strong>${observationValue(reading)}</strong></p>
      <small>Observed · ${escape(time(reading.observedAt))}</small></div>`).join('')}</div>
    ${canRequest && !agrees ? `<div class="inline controls">
      ${demoInbox ? action('send-demo-request', 'Send to asset owner (demo)', '', 'class="primary"') : ''}
      ${action('export-owner-request', 'Export owner request (demo)', '', demoInbox ? '' : 'class="primary"')}
      </div>` : ''}`;
}

export function observationComparisonMarkup(sent, scenario, check, demoInbox = false) {
  const { state, observations } = compareObservations(sent, observationRecords(sent, scenario));
  const field = observationField(sent.field);
  const messages = {
    unknown: ['Current value unknown', `No newer observation exists for ${field.label.toLowerCase()} on this asset.`],
    conflicting: ['Observations conflict', `Newer sources disagree about ${field.label.toLowerCase()}. The current value is unresolved.`],
    changed: ['Recorded value changed', 'The newer observation differs from the evidence sent with this handoff.'],
    unchanged: ['Recorded value unchanged', 'The newer observation agrees with the evidence sent with this handoff.']
  };
  const [title, description] = messages[state];
  return `<div class="observation-panels"><section class="evidence" aria-label="Evidence sent">
    <h5>Evidence sent</h5><p>${observationLabel(sent)} · <strong>${observationValue(sent)}</strong></p>
    <p>${escape(sent.summary)}</p><small>${observationSource(sent)}</small>
    </section><section class="evidence" aria-label="Latest observations">
      <h5>Latest observations</h5><p class="observation-state" data-observation-state="${state}"><strong>${title}</strong><br>${description}</p>
      ${observations.map(reading => `<div class="observation-reading"><p>${observationLabel(reading)} · <strong>${observationValue(reading)}</strong></p>
        <small>${observationSource(reading)}</small></div>`).join('')}
    </section></div>
    ${state === 'conflicting' ? `<section class="conflict-guidance" aria-label="How to resolve the conflict">
      <h5>How to resolve the conflict</h5>
      <p>${escape(field.compare)} If they still disagree, ask the resource owner to confirm which policy applies.</p>
      <form class="conflict-check" data-form="conflict-check">
        <label>Check scenario (demo)<select name="scenario" data-conflict-check-scenario>
          ${Object.entries(conflictCheckScenarios).map(([key, value]) => selectOption(key, value.label, check?.scenario ?? 'agreement')).join('')}
        </select></label>
        <button type="submit" class="primary">Run simulated conflict check</button>
      </form>
      <section aria-label="Simulated conflict check result" data-conflict-check-result>${conflictCheckResultMarkup(check?.result, true, demoInbox)}</section>
      <details>
        <summary>Open evidence for comparison</summary>
        <section aria-label="Evidence for resolving the conflict">
          <p><strong>${escape(sent.findingId)}</strong> · <code>${escape(sent.assetId)}</code> · ${observationLabel(sent)} · Synthetic data</p>
          <p class="muted">${escape(field.unavailable)}</p>
          ${[sent, ...observations].map((reading, index) => `<div class="observation-reading">
            <h6>${index === 0 ? 'Evidence sent' : escape(reading.source)} · ${observationValue(reading)}</h6>
            <p>${escape(reading.summary)}</p><small>${observationSource(reading)}</small></div>`).join('')}
        </section>
      </details>
    </section>` : ''}`;
}

function evidenceMarkup(handoff, scenario, check, demoInbox) {
  const sent = scenario && sentObservation(handoff);
  if (!sent) return handoff.evidence.map(e => `<div class="evidence"><p>${escape(e.summary)}</p>
    <small>${escape(e.confidence)} · ${escape(e.source)} · ${escape(time(e.observedAt))}</small></div>`).join('') || empty('No evidence captured.');
  return `<div class="observation-compare">
    <label>Receiver observations (demo)<select data-observation-scenario aria-label="Receiver observations (demo)">
      ${Object.entries(observationScenarios).map(([key, value]) => selectOption(key, value.label, scenario)).join('')}</select></label>
    <div data-observation-comparison aria-live="polite">${observationComparisonMarkup(sent, scenario, check, demoInbox)}</div>
    <p class="muted">Observation times belong to the synthetic scenario. Verification is a separate step.</p></div>`;
}

export function handoffSummaryMarkup(data, handoff, spatial = true, scenario, check, investigator) {
  const { finding, workspace: saved, revision: captured, ownerRequest } = handoff;
  const outgoingRequest = investigator?.outgoingRequest;
  const serviceLabel = context => context.serviceIds.map(id => data.serviceById.get(id)?.name ?? id).join(', ') || 'All services';
  const asset = data.assetById.get(finding.assetId);
  const plan = data.treatmentByFinding.get(finding.id);
  const treatment = captured.cases[finding.id];
  const replyingOnCanvas = spatial && ownerRequest && !outgoingRequest;
  const conflictingEvidence = ownerRequest ? `<section aria-label="Conflicting evidence"><h4>Conflicting evidence</h4>
    <div class="observation-panels">${ownerRequest.evidence.map(reading => `<div class="evidence">
      <p>${observationLabel(reading)} · <strong>${observationValue(reading)}</strong></p><small>${observationSource(reading)}</small>
    </div>`).join('')}</div></section>` : '';
  const pins = saved.windows.filter(w => w.contextMode === 'pinned').map(w => {
    const record = data.assetById.get(w.pinned.assetId)?.name ?? w.pinned.findingId;
    return pair(escape(catalog[w.type].title), escape([record, serviceLabel(w.pinned)].filter(Boolean).join(' · ')));
  }).join('');
  return `<article class="handoff-summary" tabindex="-1" autofocus>
    <div class="inline">${badge(finding.severity)}<span class="muted">${escape(finding.id)} · Synthetic data
      ${investigator?.outgoingDemoId ? ` · Request ${escape(investigator.outgoingDemoId.slice(0, 8))}` : ` · Exported ${escape(time(handoff.exportedAt))}`}</span></div>
    <h3>${escape(finding.title)}</h3>
    ${scenario || outgoingRequest ? `<div data-owner-return>${ownerReturnMarkup(data, handoff, investigator)}</div>` : ''}
    ${ownerRequest ? `<section class="handoff-next" aria-label="Owner next step"><h4>To ${escape(finding.owner)} · Resource owner (simulation)</h4>
      <p>${escape(observationField(ownerRequest.evidence[0].field).ownerQuestion(asset.name))} Use the saved investigation point to inspect the flagged asset and its pinned context.</p>
      <div class="inline controls">${action('handoff-saved-view', outgoingRequest ? 'Open original request view' : 'Resume investigation', '', 'class="primary"')}<small>${spatial ? `${Math.round(saved.camera.scale * 100)}% zoom · ` : ''}${escape(serviceLabel(saved.context))}</small></div>
      </section>` : `<section class="handoff-next" aria-label="Next step"><h4>Next step</h4><p>${escape(handoff.nextStep)}</p></section>`}
    ${replyingOnCanvas ? conflictingEvidence + (investigator?.demoCase ?
      `<div data-live-owner-thread>${liveOwnerThreadMarkup(handoff, investigator)}</div>` : ownerReplyForm(ownerRequest, true)) : ''}
    ${pair('Flagged asset', escape(asset.name))}${pair('Resource owner', escape(finding.owner))}
    ${pair('Finding status', `<span data-handoff-finding-status>${escape(statusOf(finding, investigator?.revision ?? captured))}</span>`)}
    ${finding.relatedAssetIds.length ? pair('Modeled dependencies', escape(finding.relatedAssetIds.map(id => data.assetById.get(id).name).join(', '))) : ''}
    ${ownerRequest ? `${replyingOnCanvas ? '' : conflictingEvidence}
      <section aria-label="Simulated conflict check result"><h4>Simulated conflict check result</h4>${conflictCheckResultMarkup(ownerRequest.check.result)}</section>
      ${spatial || outgoingRequest ? '' : ownerReplyForm(ownerRequest)}` :
      `<section aria-label="Synthetic evidence"><h4>${scenario && sentObservation(handoff) ? 'What changed since handoff?' : 'Synthetic evidence'}</h4>
      ${evidenceMarkup(handoff, scenario, check, spatial && !investigator?.liveRequest)}</section>`}
    <h4>Saved context</h4>${pair('Service', escape(serviceLabel(saved.context)))}
    ${spatial ? pair('View', `${saved.windows.length} windows · ${Math.round(saved.camera.scale * 100)}% zoom`) : ''}
    ${pins ? `<h4>Pinned windows</h4>${pins}` : '<p class="muted">No pinned windows in this handoff.</p>'}
    ${plan ? `<h4>Simulated treatment at handoff</h4>${pair('Recorded steps', `${treatment?.completed ?? 0} of ${plan.steps.length}`)}
      ${pair('Assignee', escape(plan.assignee))}${pair('Demo verification', escape(treatment?.verification ?? 'pending'))}` : ''}
    ${treatment?.decision ? `<h4>Recorded decision</h4><p>${escape(treatment.decision)}</p>` : ''}
    ${handoff.trail.length ? `<h4>Investigation trail</h4>${handoff.trail.map(c => `<div class="evidence"><strong>${escape(c.label)}</strong>
      <small> · ${escape(time(c.createdAt))}</small>${c.note ? `<p>${escape(c.note)}</p>` : ''}</div>`).join('')}` : ''}
    <div class="inline controls">${ownerRequest ? '' : action('handoff-saved-view', 'Open saved view', '', 'class="primary"')}
      ${action('return-current', 'Close handoff')}</div></article>`;
}
