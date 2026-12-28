import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const base = {
  currency: 'TRY',
  activeUsers: [100, 1000, 10000, 50000, 100000],
  premiumPriceMonthly: 299,
  annualEquivalentMonthly: 249,
  premiumConversion: 0.05,
  monthlyChurn: 0.04,
  fixed: { content: 30000, localization: 15000, support: 25000, monitoring: 5000, marketing: 50000 },
  perUser: { hosting: 0.35, postgres: 0.12, storageBandwidth: 0.08, support: 0.05 },
  paymentFeeRate: 0.035,
  storeCommissionRate: 0.15,
  acquisitionCostPerRegistered: 18,
  targetProfits: [25000, 50000, 100000, 200000, 300000],
  usage: {
    low: { aiRequests: 2, inputTokens: 500, outputTokens: 250, sttMinutes: 0.2, ttsMinutes: 0.5, aiCostPerMillionInput: 25, aiCostPerMillionOutput: 100, sttPerMinute: 0, ttsPerMinute: 0 },
    expected: { aiRequests: 8, inputTokens: 900, outputTokens: 450, sttMinutes: 1, ttsMinutes: 2, aiCostPerMillionInput: 25, aiCostPerMillionOutput: 100, sttPerMinute: 0, ttsPerMinute: 0 },
    high: { aiRequests: 20, inputTokens: 1500, outputTokens: 700, sttMinutes: 4, ttsMinutes: 8, aiCostPerMillionInput: 25, aiCostPerMillionOutput: 100, sttPerMinute: 0, ttsPerMinute: 0 },
  },
};
const money = (n) => Math.round(n * 100) / 100;
function scenario(activeUsers, mode, cfg = base) {
  const u = cfg.usage[mode];
  const paying = Math.round(activeUsers * cfg.premiumConversion);
  const free = activeUsers - paying;
  const mrrGross = paying * cfg.premiumPriceMonthly;
  const annualPlanRevenue = paying * cfg.annualEquivalentMonthly;
  const aiInput = paying * u.aiRequests * u.inputTokens;
  const aiOutput = paying * u.aiRequests * u.outputTokens;
  const aiCost = (aiInput / 1_000_000) * u.aiCostPerMillionInput + (aiOutput / 1_000_000) * u.aiCostPerMillionOutput + paying * (u.sttMinutes * u.sttPerMinute + u.ttsMinutes * u.ttsPerMinute);
  const infra = activeUsers * (cfg.perUser.hosting + cfg.perUser.postgres + cfg.perUser.storageBandwidth + cfg.perUser.support);
  const paymentFees = mrrGross * cfg.paymentFeeRate;
  const storeFees = mrrGross * cfg.storeCommissionRate;
  const variable = aiCost + infra + paymentFees + storeFees;
  const fixed = Object.values(cfg.fixed).reduce((a, b) => a + b, 0);
  const contribution = mrrGross - variable;
  const profit = contribution - fixed;
  const ltv = (cfg.premiumPriceMonthly * (1 - cfg.paymentFeeRate - cfg.storeCommissionRate) / Math.max(cfg.monthlyChurn, 0.001));
  const cacPayback = paying === 0 ? null : (cfg.acquisitionCostPerRegistered * activeUsers / paying) / Math.max(1, mrrGross / paying - variable / Math.max(paying, 1));
  return { activeUsers, freeUsers: free, payingUsers: paying, mode, conversionRate: cfg.premiumConversion, mrr: money(mrrGross), arr: money(mrrGross * 12), annualPlanRevenuePerMonth: money(annualPlanRevenue), aiCost: money(aiCost), infraCost: money(infra), paymentFees: money(paymentFees), storeFees: money(storeFees), variableCost: money(variable), fixedCost: money(fixed), grossMarginPercent: money((mrrGross - paymentFees - storeFees) / Math.max(1, mrrGross) * 100), contributionMargin: money(contribution), contributionMarginPercent: money(contribution / Math.max(1, mrrGross) * 100), operatingProfit: money(profit), costPerFreeUser: money(variable / Math.max(1, free)), costPerPayingUser: money(variable / Math.max(1, paying)), aiCostPerLearner: money(aiCost / Math.max(1, activeUsers)), cacPaybackMonths: cacPayback === null ? null : money(cacPayback), illustrativeLtv: money(ltv) };
}
const scenarios = base.activeUsers.flatMap((n) => Object.keys(base.usage).map((mode) => scenario(n, mode)));
const expected = scenarios.filter((x) => x.mode === 'expected');
const targetReach = base.targetProfits.map((target) => ({ targetOperatingProfit: target, minimumActiveUsers: expected.find((x) => x.operatingProfit >= target)?.activeUsers ?? null, minimumPayingUsers: expected.find((x) => x.operatingProfit >= target)?.payingUsers ?? null }));
const output = { generatedAt: new Date().toISOString(), assumptions: base, scenarios, targetReach, disclaimer: 'Illustrative configurable model only. Provider tariffs, taxes, store policies, retention, conversion and acquisition results are unknown; no guarantee is made.' };
const out = resolve(process.cwd(), 'docs/commercial/LANGLEARN_UNIT_ECONOMICS_OUTPUT.json');
await mkdir(dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2));
