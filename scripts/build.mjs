import {build} from 'esbuild';
import {mkdir,copyFile,cp} from 'node:fs/promises';
await mkdir('_site',{recursive:true});
await build({entryPoints:['sdk.js'],outfile:'_site/supabase-client.js',bundle:true,format:'esm',platform:'browser',minify:true});
await build({entryPoints:['travel-document-extractor.js'],outfile:'_site/travel-extractor.js',bundle:true,format:'esm',platform:'browser',minify:true});
await build({entryPoints:['survey-qr.js'],outfile:'_site/survey-qr.js',bundle:true,format:'esm',platform:'browser',minify:true,banner:{js:'/*! QR Code Generator: copyright 2009 Kazuhiko Arase, MIT. See THIRD_PARTY_SURVEY_QR.md. */'}});
await copyFile('docs/THIRD_PARTY_SURVEY_QR.md','_site/THIRD_PARTY_SURVEY_QR.md');
await mkdir('_site/ocr/lang',{recursive:true});
await mkdir('_site/ocr',{recursive:true});
await Promise.all([
 copyFile('node_modules/tesseract.js/dist/worker.min.js','_site/ocr/worker.min.js'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js','_site/ocr/tesseract-core-lstm.wasm.js'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm','_site/ocr/tesseract-core-lstm.wasm'),
 copyFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','_site/ocr/lang/eng.traineddata.gz'),
 copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','_site/pdf.worker.min.mjs'),
 copyFile('node_modules/tesseract.js/LICENSE.md','_site/ocr/TESSERACT-LICENSE.md'),
 copyFile('node_modules/tesseract.js-core/LICENSE','_site/ocr/TESSERACT-CORE-LICENSE'),
 copyFile('node_modules/pdfjs-dist/LICENSE','_site/PDFJS-LICENSE'),
 copyFile('docs/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md','_site/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md')
]);
const files=['backup-recovery.js','savings-ai.js','savings-finder-extras.js','savings-finder-upgrade.css','savings-finder.js','savings-finder-data.js','savings-finder.css','meal-ai.js','personal-ai-photo-source.js','personal-ai-photo-source.css','shopping-list-controls.css','shared-note-gallery.js','shared-note-undo.js','shared-note-file-controls.js','shared-photo-picker.html','shared-photo-picker.css','shared-photo-picker.js','shared-note.html','shared-note-guest.js','shared-page-photos.js','shared-notes.js','shared-notes.css','diy-workshop-finishes.js','diy-workshop.js','diy-workshop-plumbing.js','diy-workshop-services.js','diy-workshop-fixings.js','diy-workshop-lesson.js','diy-workshop-illustrations.js','diy-workshop.css','calendar-weather.js','surveys.html','surveys.css','surveys.js','survey-summary.js','survey-templates.js','survey-distribution.js','survey-report-pdf.js','cover-library.js','cover-gallery.js','dictation.js','quick-capture.js','link-preview.js','quick-capture.html','quick-capture.webmanifest','task-widget.js','google-session.js','google-tasks.js','tasks.js','shopping-voice.js','task-view.js','index.html','desk-background.js','app.js','idea-workspace.js','planning-builder.js','form-calculations.js','form-inputs.js','form-tables.js','form-rules.js','note-media.js','voice-recorder.js','form-templates.js','event-colours.js','budget-planner.js','payday-cycle.js','debt-tracker.js','budget-planner.css','moving-planner.js','moving-planner.css','meal-planner.js','meal-planner.css','gym.js','pack-go.js','travel-planner.js','box.js','matrix.js','calendar.js','rituals.js','google.js','storage.js','sync.js','dropbox.js','cloud-config.js','styles.css','learning-trainer.css','learning-trainer.js','learning-import.js','learning-ai.js','personal-ai.js','personal-ai-image.js','personal-ai.css','learning-scheduler.js','learning-media-zip.js','custom-form-finish.css','notebook-back.css','notebook-tabs.css','packing-design.css','task-completion.css','sw.js','manifest.webmanifest','accounts.js','account-config.js','account-ui.js','account-sync.js','_headers'];
await Promise.all(files.map(file=>copyFile(file,'_site/'+file)));
await cp('assets','_site/assets',{recursive:true});
await cp('data','_site/data',{recursive:true});
// The built-in wooden desk photograph is stored at repository root.
// Cloudflare serves _site, so explicitly include this binary asset.
await copyFile('a_clean_warmly_lit_top_down_angled_overhead_stil.png','_site/a_clean_warmly_lit_top_down_angled_overhead_stil.png');

