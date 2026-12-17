// MODIFIED from Trocker 3.5.1 (commit 677a7f4): reduced to Gmail only, translated to Hebrew. See CHANGES.html
import { loadVariable, saveVariable, updateBrowserActionButton, updateDeclarativeNetRequestRules } from './tools.js';
import { getOpenTrackerList, getClickTrackerList } from './lists.js';
import { redactUrlTokens } from './url-redact.js';

let updatingSettings = false;

chrome.storage.onChanged.addListener((changes, namespace) => {
	if (!updatingSettings) {
		restoreOptions();
	}
});

// Saves options to localStorage.
async function saveOptions() {
	updatingSettings = true;
	await saveVariable('trockerEnable', document.getElementById('trockerEnableOpt').checked);
	await saveVariable('showTrackerCount', document.getElementById('showTrackerCountOpt').checked);
	await saveVariable('exposeLinks', document.getElementById('exposeLinksOpt').checked);
	await saveVariable(
		'verbose',
		document.getElementById('verboseOpt').checked && document.getElementById('advancedOpt').checked
	);
	await saveVariable(
		'debug',
		document.getElementById('debugOpt').checked && document.getElementById('advancedOpt').checked
	);

	await updateBrowserActionButton();
	await updateDeclarativeNetRequestRules();

	let oldOpt1 = await loadVariable('useCustomLists');
	await saveVariable('useCustomLists', document.getElementById('useCustomListsOpt').checked);
	if (!oldOpt1 && oldOpt1 != (await loadVariable('useCustomLists'))) {
		// Fill empty lists with the defaults, so enabling this never leaves the blocker without a list
		if ((await loadVariable('customOpenTrackers')) === '') {
			await saveVariable('customOpenTrackers', JSON.stringify(await getOpenTrackerList(true), null, 2));
		}
		if ((await loadVariable('customClickTrackers')) === '') {
			await saveVariable('customClickTrackers', JSON.stringify(await getClickTrackerList(true), null, 2));
		}
	}

	let oldOpt = await loadVariable('advanced');
	await saveVariable('advanced', document.getElementById('advancedOpt').checked);

	if (oldOpt1 != (await loadVariable('useCustomLists'))) location.reload();
	if (oldOpt != (await loadVariable('advanced'))) location.reload();

	// Update status to let user know options were saved.
	updateStatus('ההגדרות נשמרו');
	updatingSettings = false;
}

async function restoreDefaultLists(event) {
	event.stopPropagation();
	event.preventDefault();
	if (event.target.id == 'customOpenTrackersRestore' || event.target.id == 'customClickTrackersRestore') {
		let optName = event.target.id.replace('Restore', '');
		let list;
		if (optName == 'customOpenTrackers') {
			list = await getOpenTrackerList(true);
		} else if (optName == 'customClickTrackers') {
			list = await getClickTrackerList(true);
		}
		document.getElementById(optName + 'Text').value = JSON.stringify(list, null, 2);
		updateStatus('רשימת ברירת המחדל שוחזרה. לחץ "שמירה" כדי לשמור אותה.', 'successMsg', 5000, optName + 'Status');
	}
	return false;
}

async function saveCustomLists(event) {
	event.stopPropagation();
	event.preventDefault();
	if (event.target.id == 'customOpenTrackersSave' || event.target.id == 'customClickTrackersSave') {
		let optName = event.target.id.replace('Save', '');
		try {
			let valueElem = document.getElementById(optName + 'Text');
			let jsonText = valueElem.value;
			// Sanitize json
			jsonText = JSON.stringify(JSON.parse(jsonText), null, 2);
			await saveVariable(optName, jsonText);
			valueElem.value = await loadVariable(optName);
			updateStatus('הרשימה נשמרה.', 'successMsg', 5000, optName + 'Status');
		} catch (error) {
			updateStatus(
				'הרשימה לא נשמרה, כי יש שגיאה בפורמט JSON.',
				'warningMsg',
				5000,
				optName + 'Status'
			);
		}
	}
	return false;
}

function updateStatus(innerText, className = '', timeOutMs = 1000, statusElemId = 'status') {
	let status = document.getElementById(statusElemId);
	status.innerText = innerText;
	status.className = className;
	status.style.opacity = 100;
	setTimeout(() => {
		status.style.opacity = 0;
	}, timeOutMs);
}

// Restores select box state to saved value from cache.
async function restoreOptions() {
	updatingSettings = true;
	document.getElementById('trockerEnableOpt').checked = await loadVariable('trockerEnable');

	document.getElementById('trockerEnableOpt').onchange = saveOptions;

	document.getElementById('showTrackerCountOpt').checked = await loadVariable('showTrackerCount');
	document.getElementById('showTrackerCountOpt').onchange = saveOptions;

	document.getElementById('exposeLinksOpt').checked = await loadVariable('exposeLinks');
	document.getElementById('exposeLinksOpt').onchange = saveOptions;

	document.getElementById('useCustomListsOpt').checked = await loadVariable('useCustomLists');
	document.getElementById('useCustomListsOpt').onchange = saveOptions;

	document.getElementById('customOpenTrackersText').value = await loadVariable('customOpenTrackers');
	document.getElementById('customOpenTrackersSave').onclick = saveCustomLists;
	document.getElementById('customOpenTrackersRestore').onclick = restoreDefaultLists;
	document.getElementById('customClickTrackersText').value = await loadVariable('customClickTrackers');
	document.getElementById('customClickTrackersSave').onclick = saveCustomLists;
	document.getElementById('customClickTrackersRestore').onclick = restoreDefaultLists;

	document.getElementById('verboseOpt').checked = await loadVariable('verbose');
	document.getElementById('verboseOpt').onchange = saveOptions;

	document.getElementById('debugOpt').checked = await loadVariable('debug');
	document.getElementById('debugOpt').onchange = saveOptions;

	document.getElementById('advancedOpt').checked = await loadVariable('advanced');
	document.getElementById('advancedOpt').onchange = saveOptions;

	// Showing some stats
	// Open Tracker Stats
	let allOpenTrackerBlocks = 0;
	let allOpenTrackerAllows = 0;
	let statsObj = await loadVariable('openTrackerStats');
	for (let key in statsObj) {
		if (statsObj.hasOwnProperty(key)) {
			let val = statsObj[key];
			if (!isNaN(val['blocked'])) allOpenTrackerBlocks = allOpenTrackerBlocks + val['blocked'];
			if (!isNaN(val['allowed'])) allOpenTrackerAllows = allOpenTrackerAllows + val['allowed'];
		}
	}
	document.getElementById('blockedOpenTrackers').innerHTML = allOpenTrackerBlocks;
	document.getElementById('allowedOpenTrackers').innerHTML = allOpenTrackerAllows;
	// Click Tracker Stats
	let allExposedTrackedLinks = 0;
	statsObj = await loadVariable('clickTrackerStats');
	for (let key in statsObj) {
		if (statsObj.hasOwnProperty(key)) {
			let val = statsObj[key];
			if (!isNaN(val['exposed'])) allExposedTrackedLinks = allExposedTrackedLinks + val['exposed'];
		}
	}
	document.getElementById('exposedClickTrackers').innerHTML = allExposedTrackedLinks;
	// Stats start date
	document.getElementById('statsSinceDate').innerHTML =
		'(מאז ' + new Date(await loadVariable('statsSinceDate')).toLocaleDateString('he-IL') + ')';

	document.getElementById('version').innerHTML = chrome.runtime.getManifest().version;

	if (await loadVariable('advanced')) {
		let a = document.getElementsByClassName('advancedItem');
		for (let a0 of a) a0.classList.remove('hidden');

		a = document.getElementsByClassName('customLists');
		if (await loadVariable('useCustomLists')) {
			for (let a0 of a) a0.classList.remove('hidden');
		} else {
			for (let a0 of a) a0.classList.add('hidden');
		}

		// Suspicious Domains log
		const filterSelect = document.getElementById('suspDomainsFilter');
		if (filterSelect) {
			filterSelect.onchange = renderSuspDomains;
		}
		const saveBtn = document.getElementById('saveSuspDomainsBtn');
		if (saveBtn) {
			saveBtn.onclick = saveSuspDomainsMarkdown;
		}
		const clearBtn = document.getElementById('clearSuspDomainsBtn');
		if (clearBtn) {
			clearBtn.onclick = clearSuspDomains;
		}
		await renderSuspDomains();
	} else {
		let a = document.getElementsByClassName('advancedItem');
		for (let a0 of a) a0.classList.add('hidden');
	}

	updatingSettings = false;
}

const SUSP_OPEN_BADGE_DESC =
	'כמה פעמים זוהתה מהאתר הזה תמונה שמדווחת על פתיחת המייל.';
const SUSP_CLICK_BADGE_DESC = 'כמה פעמים זוהה קישור מעקב דרך האתר הזה.';

const SUSP_REASON_LABELS = {
	'tiny-image': 'תמונה זעירה',
	'susp-path': 'כתובת תמונה חשודה',
	'tiny+susp-path': 'תמונה זעירה וכתובת חשודה',
	'path-embedded-url': 'כתובת בתוך כתובת',
	'open-tracker-host': 'אותו אתר כמו תמונת המעקב',
	'text-url-mismatch': 'הטקסט לא תואם ליעד',
	'subdomain-token': 'תת-אתר מעקב עם מזהה',
	'click-path+entropy': 'נתיב הפניה עם מזהה',
	'high-entropy-params': 'פרמטרים עם מזהה ארוך',
	'repeated-opaque-host': 'קישורים רבים דרך אותו אתר',
};

const SUSP_REASON_DESCRIPTIONS = {
	'tiny-image': 'התמונה בגודל שאופייני לפיקסל מעקב (למשל 1×1 או תמונה נסתרת).',
	'susp-path': 'כתובת התמונה מתאימה לתבנית שאופיינית למעקב פתיחה.',
	'tiny+susp-path': 'התמונה בגודל של פיקסל מעקב, וגם הכתובת שלה מתאימה לתבנית מעקב.',
	'path-embedded-url': 'בתוך הקישור מוטמעת כתובת יעד נוספת.',
	'open-tracker-host': 'הקישור מוביל לאותו אתר שממנו הגיעה תמונת מעקב באותו מייל.',
	'text-url-mismatch': 'הטקסט של הקישור מציג אתר אחד, אבל הקישור מוביל לאתר אחר.',
	'subdomain-token': 'תת-אתר שאופייני למעקב (כמו click או links) יחד עם מזהה ארוך.',
	'click-path+entropy': 'נתיב שאופייני להפניה או לספירת לחיצות, יחד עם מזהה ארוך.',
	'high-entropy-params': 'הקישור כולל מזהה ארוך, כמה פרמטרים לא מובנים או סימוני דיוור.',
	'repeated-opaque-host': 'כמה קישורים שונים באותו מייל עוברים דרך אותו אתר עם מזהים ארוכים.',
};

const SUSP_LEGEND_ITEMS = [
	{ badgeClass: 'susp_badge susp_badge_open', label: 'פתיחה: 3', desc: SUSP_OPEN_BADGE_DESC },
	{ badgeClass: 'susp_badge susp_badge_click', label: 'קישור: 3', desc: SUSP_CLICK_BADGE_DESC },
	{
		badgeClass: 'susp_reason',
		label: 'שירות דיוור: (שם)',
		desc: 'הקישור בנוי כמו קישורי המעקב של שירות דיוור מוכר.',
	},
	{
		badgeClass: 'susp_reason',
		label: 'יעד בתוך פרמטר: (שם)',
		desc: 'כתובת היעד מוסתרת בתוך אחד הפרמטרים של הקישור.',
	},
	...Object.entries(SUSP_REASON_DESCRIPTIONS).map(([reason, desc]) => ({
		badgeClass: 'susp_reason',
		label: SUSP_REASON_LABELS[reason],
		desc,
	})),
];

function labelSuspReason(reason) {
	if (!reason) return '';
	if (SUSP_REASON_LABELS[reason]) return SUSP_REASON_LABELS[reason];
	if (reason.startsWith('esp-path:')) return 'שירות דיוור: ' + reason.slice('esp-path:'.length);
	if (reason.startsWith('embedded-url-param:')) {
		return 'יעד בתוך פרמטר: ' + reason.slice('embedded-url-param:'.length);
	}
	return reason;
}

function labelSuspType(type) {
	return type === 'open' ? 'פתיחה' : type === 'click' ? 'קישור' : '';
}

let suspTooltipSeq = 0;

function initSuspTooltips() {
	// Fallback where popover="hint" is unsupported (defaults to "manual"): switch toggletips to "auto" on open
	// so click-opened popovers still light-dismiss and close on Escape.
	const probe = document.createElement('div');
	if ('popover' in probe) {
		probe.popover = 'hint';
		if (probe.popover !== 'hint') {
			document.addEventListener(
				'beforetoggle',
				(event) => {
					const target = event.target;
					if (
						event.newState === 'open' &&
						target instanceof HTMLElement &&
						target.classList.contains('susp_tooltip') &&
						target.getAttribute('popover') === 'hint'
					) {
						target.popover = 'auto';
					}
				},
				true
			);
		}
	}

	// Keep aria-expanded in sync with popover state (toggle does not bubble, so capture phase is required).
	document.addEventListener(
		'toggle',
		(event) => {
			const target = event.target;
			if (!(target instanceof HTMLElement) || !target.classList.contains('susp_tooltip') || !target.id) return;
			const expanded = event.newState === 'open' ? 'true' : 'false';
			const triggers = document.querySelectorAll(`[popovertarget="${CSS.escape(target.id)}"]`);
			for (const trigger of triggers) {
				trigger.setAttribute('aria-expanded', expanded);
			}
		},
		true
	);

	// Populate the collapsible badge legend from the single source of truth above.
	const legendEl = document.getElementById('suspBadgeLegend');
	if (legendEl) {
		legendEl.textContent = '';
		for (const entry of SUSP_LEGEND_ITEMS) {
			const dt = document.createElement('dt');
			const badge = document.createElement('span');
			badge.className = entry.badgeClass;
			badge.textContent = entry.label;
			dt.appendChild(badge);

			const dd = document.createElement('dd');
			dd.textContent = entry.desc;

			legendEl.appendChild(dt);
			legendEl.appendChild(dd);
		}
	}
}

function describeSuspReason(reason) {
	if (!reason) return '';
	if (SUSP_REASON_DESCRIPTIONS[reason]) return SUSP_REASON_DESCRIPTIONS[reason];
	if (reason.startsWith('esp-path:')) {
		const esp = reason.slice('esp-path:'.length);
		return `הקישור בנוי כמו קישורי המעקב של ${esp}.`;
	}
	if (reason.startsWith('embedded-url-param:')) {
		const key = reason.slice('embedded-url-param:'.length);
		return `כתובת היעד מוסתרת בתוך הפרמטר "${key}".`;
	}
	return '';
}

function createBadge(className, text, description = '') {
	if (!description) {
		const span = document.createElement('span');
		span.className = className;
		span.textContent = text;
		return span;
	}

	const tipId = `susp-tip-${suspTooltipSeq++}`;
	const frag = document.createDocumentFragment();

	const btn = document.createElement('button');
	btn.type = 'button';
	btn.className = `${className} susp_badge_btn`;
	btn.textContent = text;
	btn.setAttribute('interestfor', tipId);
	btn.setAttribute('popovertarget', tipId);
	btn.setAttribute('popovertargetaction', 'show');
	btn.setAttribute('aria-expanded', 'false');

	const tip = document.createElement('div');
	tip.id = tipId;
	tip.setAttribute('popover', 'hint');
	tip.setAttribute('role', 'tooltip');
	tip.className = 'susp_tooltip';
	tip.textContent = description;

	frag.appendChild(btn);
	frag.appendChild(tip);
	return frag;
}

function createSuspDomainItem(item) {
	const li = document.createElement('li');
	li.className = 'susp_domain_item';

	const header = document.createElement('div');
	header.className = 'susp_domain_header';

	const domainEl = document.createElement('strong');
	domainEl.dir = 'ltr';
	domainEl.textContent = item.domain;
	header.appendChild(domainEl);

	if (item.openLoads > 0) {
		header.appendChild(createBadge('susp_badge susp_badge_open', `פתיחה: ${item.openLoads}`, SUSP_OPEN_BADGE_DESC));
	}
	if (item.clickLoads > 0) {
		header.appendChild(
			createBadge('susp_badge susp_badge_click', `קישור: ${item.clickLoads}`, SUSP_CLICK_BADGE_DESC)
		);
	}
	for (const reason of item.reasons) {
		header.appendChild(createBadge('susp_reason', labelSuspReason(reason), describeSuspReason(reason)));
	}

	const rmBtn = document.createElement('button');
	rmBtn.type = 'button';
	rmBtn.className = 'susp_remove_btn';
	rmBtn.textContent = '×';
	rmBtn.title = `הסרת ${item.domain} מהיומן`;
	rmBtn.onclick = () => removeSuspDomain(item.domain);
	header.appendChild(rmBtn);
	li.appendChild(header);

	if (item.sampleUrls.length > 0) {
		const details = document.createElement('details');
		const summary = document.createElement('summary');
		summary.textContent = `כתובות לדוגמה (${item.sampleUrls.length})`;
		details.appendChild(summary);

		const ul = document.createElement('ul');
		ul.className = 'susp_urls';
		for (const sample of item.sampleUrls) {
			const urlLi = document.createElement('li');
			const tagParts = [labelSuspType(sample.type), labelSuspReason(sample.reason)].filter(Boolean);
			if (tagParts.length > 0) {
				const typeDesc =
					sample.type === 'open'
						? 'מעקב פתיחה'
						: sample.type === 'click'
							? 'מעקב קישור'
							: '';
				const reasonDesc = describeSuspReason(sample.reason);
				const badgeTitle = [typeDesc, reasonDesc].filter(Boolean).join(': ');
				urlLi.appendChild(createBadge('susp_reason', tagParts.join(' | '), badgeTitle));
				urlLi.appendChild(document.createTextNode(' '));
			}
			const urlEl = document.createElement('bdi');
			urlEl.dir = 'ltr';
			urlEl.textContent = sample.url;
			urlLi.appendChild(urlEl);
			ul.appendChild(urlLi);
		}
		details.appendChild(ul);
		li.appendChild(details);
	}

	return li;
}

async function getFilteredSuspDomains() {
	const filterEl = document.getElementById('suspDomainsFilter');
	const filterVal = filterEl ? filterEl.value : 'all';

	const suspDomainsObj = (await loadVariable('suspDomains')) || {};
	const entries = Object.entries(suspDomainsObj)
		.map(([domain, rec]) => {
			const openLoads = typeof rec.openLoads === 'number' ? rec.openLoads : rec.loads || 0;
			const clickLoads = typeof rec.clickLoads === 'number' ? rec.clickLoads : 0;
			return {
				domain,
				loads: rec.loads || openLoads + clickLoads,
				openLoads,
				clickLoads,
				reasons: Array.isArray(rec.reasons) ? rec.reasons : [],
				sampleUrls: Array.isArray(rec.sampleUrls)
					? rec.sampleUrls.map((s) =>
							typeof s === 'string'
								? { url: s, type: '', reason: '' }
								: { url: s.url || '', type: s.type || '', reason: s.reason || '' }
						)
					: [],
				lastSeen: rec.lastSeen || 0,
			};
		})
		.filter((item) => (filterVal === 'open' ? item.openLoads > 0 : filterVal === 'click' ? item.clickLoads > 0 : true))
		.sort((a, b) => b.lastSeen - a.lastSeen || b.loads - a.loads);

	return { entries, filterVal };
}

function formatSuspDomainsMarkdown(entries, filterVal, redact) {
	const lines = [
		`## אתרים חשודים (סינון: ${{ all: 'הכול', open: 'פתיחה', click: 'קישורים' }[filterVal]}, כמות: ${entries.length}${redact ? ', מזהים הוסתרו' : ''})`,
		'',
	];
	entries.forEach((item, idx) => {
		const counts = [];
		if (item.openLoads > 0) counts.push(`פתיחה: ${item.openLoads}`);
		if (item.clickLoads > 0) counts.push(`קישור: ${item.clickLoads}`);
		const reasonsStr =
			item.reasons.length > 0 ? ` | סיבות: ${item.reasons.map(labelSuspReason).join(', ')}` : '';
		const lastSeenStr = item.lastSeen ? ` | זוהה לאחרונה: ${new Date(item.lastSeen).toLocaleString('he-IL')}` : '';
		lines.push(
			`${idx + 1}. **${item.domain}** — ${counts.join(', ') || `סך הכול: ${item.loads}`}${reasonsStr}${lastSeenStr}`
		);
		const sampleCounts = new Map();
		for (const sample of item.sampleUrls) {
			const tagParts = [labelSuspType(sample.type), labelSuspReason(sample.reason)].filter(Boolean);
			const tag = tagParts.length > 0 ? `\`[${tagParts.join(' | ')}]\` ` : '';
			const displayUrl = redact ? redactUrlTokens(sample.url) : sample.url;
			const line = `${tag}\`${displayUrl}\``;
			sampleCounts.set(line, (sampleCounts.get(line) || 0) + 1);
		}
		for (const [line, count] of sampleCounts.entries()) {
			lines.push(`   - ${line}${count > 1 ? ` (×${count})` : ''}`);
		}
	});
	return lines.join('\n');
}

async function saveSuspDomainsMarkdown(event) {
	if (event) {
		event.preventDefault();
		event.stopPropagation();
	}
	const { entries, filterVal } = await getFilteredSuspDomains();
	if (entries.length === 0) {
		updateStatus('אין ביומן מה לשמור.', 'warningMsg', 2500);
		return;
	}
	const redactEl = document.getElementById('redactSuspTokensOpt');
	const redact = redactEl ? redactEl.checked : true;
	const markdown = formatSuspDomainsMarkdown(entries, filterVal, redact);

	const dateStr = new Date().toISOString().slice(0, 10);
	const filename = `suspicious-domains-${dateStr}.md`;
	const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 1000);

	updateStatus(
		`נשמרו ${entries.length} אתרים בקובץ ${filename}${redact ? ' (מזהים הוסתרו)' : ''}.`,
		'successMsg',
		2500
	);
}

async function renderSuspDomains() {
	const container = document.getElementById('suspDomains');
	if (!container) return;

	suspTooltipSeq = 0;
	const { entries } = await getFilteredSuspDomains();

	container.textContent = '';
	if (entries.length === 0) {
		const empty = document.createElement('p');
		empty.className = 'text_disabled';
		empty.textContent = 'היומן ריק.';
		container.appendChild(empty);
		return;
	}

	const ol = document.createElement('ol');
	ol.className = 'susp_list';
	for (const item of entries) {
		ol.appendChild(createSuspDomainItem(item));
	}
	container.appendChild(ol);
}

async function removeSuspDomain(key) {
	let suspDomainsObj = (await loadVariable('suspDomains')) || {};
	delete suspDomainsObj[key];
	await saveVariable('suspDomains', suspDomainsObj);
	await renderSuspDomains();
}

async function clearSuspDomains(event) {
	if (event) {
		event.preventDefault();
		event.stopPropagation();
	}
	await saveVariable('suspDomains', {});
	await renderSuspDomains();
	updateStatus('היומן נוקה.');
}

document.addEventListener('DOMContentLoaded', () => {
	initSuspTooltips();
	restoreOptions();
});
