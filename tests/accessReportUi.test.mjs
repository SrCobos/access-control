import test from 'node:test';
import assert from 'node:assert/strict';
import { reportDateRange, getReportScope, defaultReportDraft, reportFiltersFromDraft, reportLabel } from '../src/lib/accessReportUi.js';
import { accessReportParams } from '../src/lib/accessReportParams.js';
const member = (role, fran_id = null, scope_coto_id = null, is_active = true) => ({role, fran_id, scope_coto_id, is_active});
test('inclusive end date: midnight of the next local day', () => {
  const {from,to} = reportDateRange('2026-11-29','2026-11-29');
  assert.equal(from,new Date(2026,10,29).toISOString());
  assert.equal(to,new Date(2026,10,30).toISOString());
});
test('invalid and inverted ranges rejected', () => {
  for (const [a,b] of [['2026-02-30','2026-03-01'],['2026-11-30','2026-11-29'],['','2026-11-29']]) assert.equal(reportDateRange(a,b),null);
});
test('global superadmin ignores other memberships', () => {
  const s = getReportScope([member('resident','r'), member('superadmin'), member('admin','f','c')]);
  assert.equal(s.allowed,true); assert.equal(s.franId,''); assert.equal(s.cotoId,'');
});
test('single administrative scope ignores resident and inactive memberships', () => {
  const s = getReportScope([member('resident','r'), member('admin','f','c'),member('admin','other',null,false)]);
  assert.equal(s.franId,'f'); assert.equal(s.cotoId,'c');
  const params = accessReportParams(reportFiltersFromDraft({...defaultReportDraft(s),franId:'other',cotoId:'other'},s),2,50);
  assert.equal(params.p_fran_id,'f'); assert.equal(params.p_coto_id,'c'); assert.equal(params.p_page,2); assert.equal(params.p_page_size,50);
});
test('multi-membership scopes and non-administrative roles', () => {
  assert.equal(getReportScope([member('guard','a'),member('resident','a')]).allowed,false);
  assert.equal(getReportScope([member('admin','a','c'),member('admin','a')]).cotoId,'');
  assert.equal(getReportScope([member('admin','a'),member('admin','b')]).franId,'');
});
test('default 30 calendar days and stable translations', () => {
  const d=defaultReportDraft(getReportScope([member('superadmin')]),new Date(2026,10,29,12));
  assert.equal(d.start,'2026-10-31'); assert.equal(d.end,'2026-11-29');
  assert.equal(reportLabel('invalid_pin'),'PIN inválido'); assert.equal(reportLabel('unknown'),'unknown'); assert.equal(reportLabel(null),'—');
});
