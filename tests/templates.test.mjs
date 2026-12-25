import test from 'node:test';
import assert from 'node:assert/strict';
import {plannerTemplates,plannerCategories,plannerIcons,plannerCatalogueTools,plannerFlows,availableApplications} from '../templates.js';

test('the template catalogue exports all existing IDs and keeps the current flow relationships',()=>{
 const ids=plannerTemplates.map(t=>t.id);
 assert.deepEqual(ids,'gym,pack-go,holiday,celebration,project,move,moving-planner,home-improvement,meal-week,learning-plan,presentation,conference,weekend,family-event,purchase,garden,fitness-project,creative,household-budget,volunteer,job-change,busy-period,season,normal-day,morning,evening,weekly-reset,time-audit,energy,task-triage,desk,digital,email,paperwork,household,meal-routine,money-admin,learning-log,habit,procrastination,decision,boundaries,monthly-review'.split(','));
 assert.equal(new Set(ids).size,ids.length);
 for(const t of plannerTemplates) {
  assert.ok(t.title&&t.summary&&Array.isArray(t.sections)&&Array.isArray(t.columns));
  if(t.id!=='moving-planner')assert.equal(plannerFlows[t.id].columns.length,4);
 }
 for(const category of plannerCategories) {
  assert.ok(category.templates.length);
  for(const tool of category.templates)assert.ok(availableApplications.some(app=>app.id===tool));
 }
});
