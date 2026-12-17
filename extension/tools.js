// MODIFIED from Trocker 3.5.1 (commit 677a7f4): reduced to Gmail only, translated to Hebrew. See CHANGES.html
import { getOpenTrackerList } from './lists.js';

async function getRequestRules() {
	let openList = await getOpenTrackerList();
	let openBlockPatterns = [];
	for (let item of openList) {
		openBlockPatterns.push(...item.patterns);
		openBlockPatterns.push(...item.domains);
	}
	let openRules = openBlockPatterns.map((pattern, index) => ({
		id: 1 + index,
		priority: 1,
		action: {
			type: 'block',
		},
		condition: {
			urlFilter: pattern,
			resourceTypes: ['image', 'media'],
			initiatorDomains: ['mail.google.com', 'googleusercontent.com'],
		},
	}));

	return openRules;
}

export async function updateDeclarativeNetRequestRules() {
	// Get arrays containing new and old rules
	const oldRules = await chrome.declarativeNetRequest.getDynamicRules();
	const oldRuleIds = oldRules.map((rule) => rule.id);
	let trockerEnabled = await loadVariable('trockerEnable');
	const newRules = trockerEnabled ? await getRequestRules() : [];

	// Use the arrays to update the dynamic rules
	await chrome.declarativeNetRequest.updateDynamicRules({
		removeRuleIds: oldRuleIds,
		addRules: newRules,
	});

	const ruleSetIds = ['DNR_proxy_rules'];
	await chrome.declarativeNetRequest.updateEnabledRulesets(
		trockerEnabled
			? {
					disableRulesetIds: [],
					enableRulesetIds: ruleSetIds,
				}
			: {
					disableRulesetIds: ruleSetIds,
					enableRulesetIds: [],
				}
	);
}

function setBrowserActions(options) {
	let iconCallback = function () {
		if (chrome.runtime.lastError) {
			return;
		}
		if (options.tabId === undefined) {
			chrome.action.setBadgeText({ text: options.badgeText });
		} else {
			chrome.action.setBadgeText({ text: options.badgeText, tabId: options.tabId });
		}
		chrome.action.setBadgeBackgroundColor({ color: options.color });
	};
	chrome.action.setIcon({ path: options.iconPaths }, iconCallback);
	//chrome.browserAction.setIcon({ tabId: options.tabId, path: options.iconPaths }, iconCallback);
}

export async function updateBrowserActionButton(tabId, trackerCount) {
	let browserActionOptions = {
		tabId: tabId,
	};

	if ((await loadVariable('trockerEnable')) == true) {
		browserActionOptions.iconPaths = 'img/icon_on.png';
		browserActionOptions.color = [208, 0, 24, 255];
	} else {
		browserActionOptions.iconPaths = 'img/icon_off.png';
		browserActionOptions.color = [190, 190, 190, 230];
	}
	browserActionOptions.badgeText = '';
	if (trackerCount > 0) browserActionOptions.badgeText = trackerCount.toString();
	setBrowserActions(browserActionOptions);
}

async function loadFromStorage(objName) {
	return (await chrome.storage.local.get([objName]))[objName];
}

async function cacheObject(objName, obj) {
	await chrome.storage.local.set({ [objName]: obj });
}

export async function loadVariable(varName) {
	let varValue = await loadFromStorage(varName);

	// If variable is not valid or not defined, return and save the default value
	if (varName == 'trockerEnable' && varValue === undefined) {
		varValue = true;
		cacheObject(varName, varValue);
	}
	if (varName == 'showTrackerCount' && varValue === undefined) {
		varValue = true;
		cacheObject(varName, varValue);
	}
	if (varName == 'exposeLinks' && varValue === undefined) {
		varValue = true;
		cacheObject(varName, varValue);
	} // Let the default be to expose tracking images
	if (varName == 'linkBypassTimeout' && varValue === undefined) {
		varValue = 11;
		cacheObject(varName, varValue);
	}
	if (varName == 'useCustomLists' && varValue === undefined) {
		varValue = false;
		cacheObject(varName, varValue);
	}
	if (varName == 'customOpenTrackers' && varValue === undefined) {
		varValue = '';
		cacheObject(varName, varValue);
	}
	if (varName == 'customClickTrackers' && varValue === undefined) {
		varValue = '';
		cacheObject(varName, varValue);
	}
	if (varName == 'openTrackerStats' && varValue === undefined) {
		varValue = {};
		cacheObject(varName, varValue);
	}
	if (varName == 'clickTrackerStats' && varValue === undefined) {
		varValue = {};
		cacheObject(varName, varValue);
	}
	if (varName == 'statsSinceDate' && (varValue === undefined || new Date(varValue) == 'Invalid Date')) {
		varValue = Date.now(); // a Date object is not preserved by chrome.storage
		cacheObject(varName, varValue);
	}
	if (varName == 'suspDomains' && varValue === undefined) {
		varValue = {};
		cacheObject(varName, varValue);
	}
	if (varName == 'advanced' && varValue === undefined) {
		varValue = false;
		cacheObject(varName, varValue);
	}
	if (varName == 'verbose' && varValue === undefined) {
		varValue = false;
		cacheObject(varName, varValue);
	}
	if (varName == 'debug' && varValue === undefined) {
		varValue = false;
		cacheObject(varName, varValue);
	}

	// Obsolete
	if (varName == 'allowedTrackerLinks' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}
	if (varName == 'blockedTrackerLinks' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}
	if (varName == 'allowedYWOpenTrackers' && isNaN(varValue)) {
		varValue = await loadVariable('allowedTrackerLinks');
		cacheObject(varName, varValue);
	}
	if (varName == 'blockedYWOpenTrackers' && isNaN(varValue)) {
		varValue = await loadVariable('blockedTrackerLinks');
		cacheObject(varName, varValue);
	}
	if (varName == 'allowedSKOpenTrackers' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}
	if (varName == 'blockedSKOpenTrackers' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}
	if (varName == 'allowedYWClickTrackers' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}
	if (varName == 'bypassedYWClickTrackers' && isNaN(varValue)) {
		varValue = 0;
		cacheObject(varName, varValue);
	}

	return varValue;
}

export async function saveVariable(varName, varValue) {
	await loadVariable(varName); // This make sure dataCache exists
	await cacheObject(varName, varValue);
	return await loadVariable(varName);
}

async function getStat(statObjName, statName, fieldName) {
	let statObj = await loadVariable(statObjName);
	if (statObj[statName] === undefined) statObj[statName] = {};
	if (isNaN(statObj[statName][fieldName])) {
		statObj[statName][fieldName] = 0;
		await saveVariable(statObjName, statObj);
	}
	return statObj[statName][fieldName];
}

async function setStat(statObjName, statName, fieldName, fieldValue) {
	await getStat(statObjName, statName, fieldName); // Make sure stat exists
	let statObj = await loadVariable(statObjName);
	statObj[statName][fieldName] = fieldValue;
	await saveVariable(statObjName, statObj);
}

export async function statPlusN(statObjName, statName, fieldName, N) {
	await setStat(statObjName, statName, fieldName, (await getStat(statObjName, statName, fieldName)) + N);
}

export async function statPlusPlus(statObjName, statName, fieldName) {
	await statPlusN(statObjName, statName, fieldName, 1);
}

const MAX_SUSP_DOMAINS = 50;
const MAX_SUSP_SAMPLES_PER_DOMAIN = 5;
const MAX_SUSP_REASONS_PER_DOMAIN = 8;

let suspLogQueue = Promise.resolve();

export function logSuspURLs(entries) {
	if (!Array.isArray(entries) || entries.length === 0) return Promise.resolve();
	suspLogQueue = suspLogQueue
		.then(() => _logSuspURLsImpl(entries))
		.catch((err) => console.error('Failed to log suspicious URLs:', err));
	return suspLogQueue;
}

export async function logSuspURL(url, type = 'open', reason = '') {
	return logSuspURLs([{ url, type, reason }]);
}

function normalizeSuspDomainRecord(rec, now) {
	const base = rec && typeof rec === 'object' ? rec : {};
	const loads = typeof base.loads === 'number' ? base.loads : 0;
	return {
		loads,
		openLoads: typeof base.openLoads === 'number' ? base.openLoads : loads,
		clickLoads: typeof base.clickLoads === 'number' ? base.clickLoads : 0,
		reasons: Array.isArray(base.reasons) ? base.reasons : [],
		sampleUrls: Array.isArray(base.sampleUrls) ? base.sampleUrls : [],
		lastSeen: typeof base.lastSeen === 'number' ? base.lastSeen : now,
	};
}

function pushBoundedUnique(arr, value, maxLen) {
	if (!value || arr.includes(value)) return;
	arr.push(value);
	if (arr.length > maxLen) {
		arr.splice(0, arr.length - maxLen);
	}
}

function pushBoundedSample(arr, sample, maxLen) {
	if (!sample || !sample.url) return;
	const exists = arr.some((item) => (typeof item === 'string' ? item === sample.url : item && item.url === sample.url));
	if (exists) return;
	arr.push(sample);
	if (arr.length > maxLen) {
		arr.splice(0, arr.length - maxLen);
	}
}

async function _logSuspURLsImpl(entries) {
	if (!(await loadVariable('advanced'))) return;

	let suspDomainsObj = await loadVariable('suspDomains');
	if (!suspDomainsObj || typeof suspDomainsObj !== 'object') {
		suspDomainsObj = {};
	}

	let changed = false;
	const now = Date.now();
	for (const entry of entries) {
		const url = typeof entry === 'string' ? entry : entry && entry.url;
		const type = typeof entry === 'object' && entry && entry.type === 'click' ? 'click' : 'open';
		const reason = typeof entry === 'object' && entry && entry.reason ? entry.reason : '';
		if (!url) continue;

		const urlDomain = extractDomain(url);
		if (!urlDomain) continue;

		const rec = normalizeSuspDomainRecord(suspDomainsObj[urlDomain], now);
		rec.loads++;
		if (type === 'click') rec.clickLoads++;
		else rec.openLoads++;
		rec.lastSeen = now;

		pushBoundedUnique(rec.reasons, reason, MAX_SUSP_REASONS_PER_DOMAIN);
		pushBoundedSample(rec.sampleUrls, { url, type, reason }, MAX_SUSP_SAMPLES_PER_DOMAIN);
		suspDomainsObj[urlDomain] = rec;
		changed = true;
	}

	if (!changed) return;

	const keys = Object.keys(suspDomainsObj);
	if (keys.length > MAX_SUSP_DOMAINS) {
		keys.sort((a, b) => (suspDomainsObj[a].lastSeen || 0) - (suspDomainsObj[b].lastSeen || 0));
		for (let i = 0; i < keys.length - MAX_SUSP_DOMAINS; i++) {
			delete suspDomainsObj[keys[i]];
		}
	}
	await saveVariable('suspDomains', suspDomainsObj);
}

function extractDomain(url) {
	let domain;
	//find & remove protocol (http, ftp, etc.) and get domain
	if (url.indexOf('://') > -1) {
		domain = url.split('/')[2];
	} else {
		domain = url.split('/')[0];
	}

	//find & remove port number
	domain = domain.split(':')[0];

	return domain;
}
