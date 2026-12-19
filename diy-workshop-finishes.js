const q=(question,answers,correct,explanations)=>({question,answers,correct,explanations});
const video=(id,title,source)=>({url:'https://www.youtube.com/watch?v='+id,title,source});

export const patchLesson={
 id:'patch',title:'Patch holes, cracks and dents',icon:'wall',medal:'Smooth Finish',time:30,difficulty:'Beginner',
 intro:'Choose the right repair for a nail hole, dent, stable hairline crack or small hole in plasterboard. Allow extra time for drying and painting.',
 principles:[
  'Plasterboard has a gypsum core with paper faces. Sound paper helps hold the panel together. A dent or shallow chip can be filled without cutting away more material.',
  'A suitable filler bonds to clean, sound edges. A through-hole within a repair patch’s stated size limit needs backing so the filler does not fall into the cavity.',
  'A feathered edge spreads the change in surface height. Primer can help a porous patch take paint evenly so it does not show through.'
 ],
 diagram:['Sound wall face','Hole or dent','Filler or supported patch','Feathered edges'],
 tools:[
  ['Interior filler and filling knife','Choose a product rated for the wall type and repair depth.','part'],
  ['Self-adhesive repair patch','Supports a small through-hole on sound board, within the manufacturer’s size limit.','wall'],
  ['Fine sanding block and dust control','Level dried filler without abrading the paper face.','cloth'],
  ['Compatible primer and matching paint','Bring the repaired spot to the same sheen as the surrounding surface.','paint']
 ],
 safety:[
  'Stop for damp, soft or mouldy board, a spreading or recurring crack, or sticking doors nearby. Address the cause first; a cosmetic repair will not fix it.',
  'Do not sand, drill or scrape an old textured or unidentified coating. It could contain asbestos or lead. Get it assessed first.',
  'Do not probe into the wall or work near a damaged cable, pipe or socket. Leave large, damaged ceiling or fire-rated assemblies to an appropriate trade. Protect eyes and control dust when sanding known modern filler.'
 ],
 video:video('fV-FK3QERPg','Fill small holes and cracks','Wickes'),
 sources:[['Wickes: wall-filling guide','https://www.wickes.co.uk/how-to-guides/home-maintenance/filling-holes-in-wall'],['HSE: where asbestos can be found','https://www.hse.gov.uk/asbestos/location-materials.htm'],['RICS: signs of movement and subsidence','https://www.rics.org/consumer-guides/subsidence']],
 steps:[
  ['Identify the defect','On a dry, sound surface, a pinhole, stable hairline crack or shallow dent usually needs only filler. Use a rated repair patch for a small through-hole; seek advice for larger or uncertain damage.'],
  ['Prepare sound edges','Protect the floor. Remove only loose material from a known safe surface, then remove dust without pushing tools into the wall cavity.'],
  ['Fill or bridge','Press filler firmly into a shallow defect, building up in thin layers where the label requires. For a through-hole, apply the rated patch to sound board and skim it per instructions.'],
  ['Feather, dry and level','Draw the knife over the repair, tapering out beyond its edges. Allow the full drying time on the label. Sand lightly only if needed; stop before cutting into the paper face.'],
  ['Blend the finish','Remove dust. Prime as directed and match the original paint finish. Check from the side under natural light; a shallow dip may need one more thin coat of filler.']
 ],
 trouble:[['Filler has sunk','It shrank while drying or was too thick.','Let it dry and build up a second thin coat within the label limits.'],['Patch shows through paint','The filler still has a ridge, or the repaired spot has a different sheen.','Check with side light; level gently when dry and prime as directed.'],['A crack returns or widens','Movement or damp may be unresolved.','Stop filling and investigate with an appropriate trade or surveyor.']],
 practice:['Fill a small pinhole on a sound modern surface or offcut.','Smooth a shallow dent and check the dry finish with light from the side.'],
 quiz:[
  q('When is the patch ready to decorate?',['When it first looks white','After it has dried as specified on the pack','Immediately after filling'],1,['Colour alone is not a drying test.','Follow the product’s drying time and conditions.','Wet filler can shrink or lift.']),
  q('What does a rated mesh patch do over a through-hole?',['Supports filler across the gap','Stops all building movement','Replaces a damaged fire barrier'],0,['It bridges a small opening on sound board.','A patch does not fix movement.','Fire-rated assemblies need an appropriate repair.']),
  q('What is a suitable first repair for a stable shallow dent?',['Remove the entire board','Drive a screw into the dent','Fill and feather over sound material'],2,['A shallow surface defect does not need new board.','A screw does not flatten the surface.','A suitable filler can restore the profile.']),
  q('The board is damp and soft. What comes first?',['Find the cause and assess the damage','Add more filler','Seal it quickly with paint'],0,['Water damage must be dealt with before decoration.','Filler needs a sound surface.','Paint can hide but not solve damp.']),
  q('A diagonal crack is widening. What should you do?',['Refill it every week','Get it assessed before repairing','Sand the wall more aggressively'],1,['Repeated filling masks a changing problem.','Widening cracks can indicate movement.','Sanding does not address movement.'])
 ]
};

export const finishLessons=[{
 id:'sand-stain',title:'Sand and stain bare wood',icon:'sanding',medal:'Grain Reader',time:35,difficulty:'Beginner',
 intro:'Prepare a bare solid-wood offcut and test a finish that shows the grain. Allow separate drying time between coats.',
 principles:['Abrasive scratches become finer as you move to higher grit numbers. Sanding with the grain makes the final scratches less visible.','Bare timber absorbs stain differently by species, grain and previous sanding. Glue, old finishes and dust interfere with absorption.','Stain adds colour. It does not always provide wear or water resistance; use a compatible protective finish if the product calls for it.'],
 diagram:['Bare wood and grain','Progressively finer sanding','Even stain coat','Compatible protective finish'],
 tools:[['Sanding block and abrasives','Use the grit range specified for the stain and timber.','sanding'],['Clamp and bare timber offcut','Practise on the same species and keep the work still.','ruler'],['Suitable extraction and dust protection','Control dust at source, protect eyes and use suitable respiratory protection.','shield'],['Interior stain, applicator and compatible topcoat','Read all labels and test the entire finish system.','paint']],
 safety:['Use modern, known bare wood. Do not sand unidentified old coatings or suspected lead paint. Thin veneer can be sanded through; start with solid scrap.','Control wood dust at the source and wear suitable protection. Keep the area ventilated; do not dry-sweep dust or blow it into the air.','Follow the product’s ventilation, ignition and waste instructions. If using oil-based products, follow the label for safe handling and disposal of oily cloths.'],
 video:video('W7t0uOauajA','Staining unfinished wood: a water-based example','Minwax'),
 sources:[['HSE: cutting and sanding wood','https://www.hse.gov.uk/construction/healthrisks/hazardous-substances/cutting-and-sanding-wood.htm'],['Liberon: water-based interior wood dye','https://liberon.co.uk/product/palette-wood-dye/']],
 steps:[['Secure a test piece','Use sound bare wood of the same species as the job, and mark the grain direction.'],['Sand progressively','Start with the least coarse grit that removes the marks, then work through finer grits as the product specifies. Keep even pressure and finish along the grain.'],['Clean and test the whole finish','Remove dust using suitable extraction and the label’s surface preparation method. Test on the offcut, including the topcoat; judge the dry result in good light.'],['Apply an even coat','Work along the grain in manageable lengths with a wet edge, so one area does not dry before the adjacent pass. Wipe off excess only if directed by the label.'],['Dry, then protect','Follow drying and recoating times. Apply a compatible clear coat if required and allow it to cure before use.']],
 trouble:[['Dark marks across the grain','Coarse scratches are absorbing colour.','Practise a finer along-grain finish on scrap before repeating.'],['Pale patches near a joint','Glue residue or a finish blocks absorption.','On suitable bare wood, remove residue and test again.'],['Dark bands where passes meet','The previous pass dried before overlap.','Work along the whole board in smaller sections and maintain a wet edge.'],['Colour is uneven','The wood absorbs at different rates.','Test a manufacturer-approved conditioner or a different compatible product.']],
 practice:['Sand one offcut in steps and compare across-grain and along-grain scratches.','Make and label two stain samples; compare them after drying with the intended topcoat.'],
 quiz:[
  q('Which final sanding direction makes scratches less obvious?',['Across the grain','With the grain','In circles at random'],1,['Across-grain scratches stand out.','Along-grain scratches blend with the fibres.','Random sanding can leave visible swirls.']),
  q('What is the best test for colour?',['The same timber, prepared and finished the same way','The colour of the tin lid','A different piece of plastic'],0,['The wood and preparation control absorption.','The lid does not show how your timber absorbs it.','Plastic is not an equivalent surface.']),
  q('What should you do with an unknown old coating?',['Sand it outdoors','Sand it with coarse paper','Stop and identify the coating first'],2,['Working outdoors does not remove the exposure risk.','Coarse abrasion can release hazardous dust.','Older coatings can contain lead or other hazards.']),
  q('What helps prevent overlapping dark bands?',['Let each pass dry before continuing','Keep a wet edge and work evenly','Leave puddles between each pass'],1,['Overlapping a dried edge can build colour.','A wet edge helps neighbouring passes blend.','Puddles dry unevenly.']),
  q('Does stain always give wear protection?',['No: check the product and use a compatible finish if needed','Yes: stain is always a varnish','Yes: another coat always makes it waterproof'],0,['Colour and protection are different jobs.','Not all stains contain a protective finish.','More stain does not guarantee water resistance.'])
 ]
},{
 id:'seat-upholstery',title:'Reupholster a removable chair seat',icon:'seat',medal:'Neat Corners',time:50,difficulty:'Beginner',
 intro:'Recover one sound, removable dining-chair seat pad. Leave sprung, antique or structurally damaged seats to an upholsterer.',
 principles:['A simple drop-in pad has a rigid base, cushioning and a cover turned under the board. Some pads also include a fire barrier or interliner.','Tacking opposite centres first keeps the fabric grain or motif straight. Alternate sides before making corners so tension stays even.','Fabric folds need room. Too much bulk under corners or around fittings can make the pad rock or stop it sitting flush.'],
 diagram:['Upholstery cover','Existing barrier where fitted','Padding','Solid base and original fixing points'],
 tools:[['Correct screwdriver and staple lifter','Remove original fixings and lift old staples without splitting the board.','driver'],['Upholstery fabric and shears','Choose suitable material; use the old cover to judge the wrap allowance.','cloth'],['Manual stapler and short, suitable staples','Test holding power and check the legs do not break through the base.','part'],['Eye protection and a tray','Catch old staples and protect against fragments.','shield']],
 safety:['Start only with a sound, dry, removable solid-board seat. Stop for damage, loose joints, sprung construction, uncertain old padding or damaged fire barriers.','Keep fingers clear of the stapler’s nose, wear eye protection and unload it before clearing a jam. Put old staples straight into a suitable container.','Keep original labels and sound fire barriers. Ask an upholstery supplier or professional about a compatible cover, foam and interliner if replacing anything beyond the cover. Fire-resistant fabric alone does not guarantee a safe assembly.'],
 video:video('m5qyO-YjtqM','Recover a drop-in chair seat','Howcast'),
 sources:[['Just Fabrics: reupholster a drop-in seat pad','https://www.justfabrics.co.uk/blogs/inspiration/how-to-reupholster-a-drop-in-seat-pad-the-jf-academy'],['FIRA: furniture fire-safety guidance','https://www.fira.co.uk/technical-information/flammability/flammability-guide-fire-safety-of-furniture-and-furnishings-in-the-home-rev-2-feb-2026']],
 steps:[['Inspect and label','Check the frame and board. Photograph original fixings, mark the front and lift the pad without forcing it.'],['Lift staples and keep the pattern','Use a suitable staple lifter to release the old cover without damaging sound layers beneath. Keep the old cover to estimate fabric allowance.'],['Lay out the new fabric','Place it face down, align the motif and leave enough material for padding thickness, wrap and a safe gripping margin.'],['Tack opposite centres first','Check the front after the first four staples. Work outwards, alternating sides, smoothing gently. Make neat folds at the corners last and leave fixing holes clear.'],['Check fit and refit','Trim excess only after checking the fit. Reuse the original fixings, ensure the pad sits flat and secure and inspect the chair before sitting.']],
 trouble:[['Pattern pulls to one side','The cloth shifted or tension is unequal.','Lift the nearest staples and realign before adding more.'],['Staples poke through','The staple legs are too long.','Stop, remove them and test suitable shorter staples on scrap.'],['The pad won’t sit flush','Fabric folds may be too bulky.','Flatten and redistribute excess material without forcing the pad.']],
 practice:['Wrap a scrap of fabric on an offcut and make four centre tacks with matching tension.','Fold one flat corner and compare the underside and face before tackling a real seat.'],
 quiz:[
  q('What is a good first project?',['A sprung antique armchair','A structural chair-frame repair','A sound removable board-backed seat'],2,['Springs and antiques need specialist techniques.','Covering does not make a weak frame safe.','A solid removable pad is a manageable first job.']),
  q('Where should the first staples go?',['At opposite centres','All around one corner','Into the mounting holes'],0,['Opposite centres help centre the cover.','Starting at a corner can pull the motif off line.','Mounting holes must stay clear.']),
  q('The fabric twists when viewed from the front. What helps?',['Stretch the same side harder','Lift nearby staples and realign','Trim the exposed front fabric'],1,['Uneven tension can worsen twisting.','Releasing and re-tacking lets you reset the alignment.','Do not trim the visible surface.']),
  q('Why should the pad be test-fitted before trimming?',['To check whether folded fabric interferes with the frame','To loosen the original screws','To compress damaged foam'],0,['Corner bulk can prevent flush seating.','Original fixings should hold the pad securely.','Unsound foam needs a suitable replacement plan.']),
  q('What if the fire barrier is damaged?',['Remove it and fit any cover','Tape across it and continue','Stop and ask an upholsterer about a compatible system'],2,['Removing the barrier can change fire performance.','Tape is not an approved repair by itself.','An expert can advise on the whole assembly.'])
 ]
},{
 id:'fasteners-joinery',title:'Use fasteners and make simple timber joints',icon:'joint',medal:'Square Joint',time:40,difficulty:'Beginner',
 intro:'Make a square, non-loadbearing joint on scrap wood while learning when to use screws, pins, glue or dowels.',
 principles:['Pins and nails suit some light trim; screws grip and can often be removed. Choose the fastening for the material, thickness and use.','A pilot hole guides the screw in the receiving piece. A clearance hole in the first piece can let the screw pull the boards together; a countersink seats a matching flat head.','A butt joint joins edges or ends directly. A lap overlaps pieces for a broader contact area. Plain end-grain glue is not enough for a loaded joint; alignment matters if you use dowels.'],
 diagram:['Clearance in first board','Pilot in receiving board','Countersunk head','Butt and overlap examples'],
 tools:[['Pre-cut softwood, pencil and square','Set out a simple joint and check its alignment.','ruler'],['Clamps and backing scrap','Hold the pieces firmly and protect the bench.','part'],['Drill/driver, suitable bits and wood screws','Choose pilot size and screw length for the wood and fastener.','drill'],['Eye protection and optional wood adhesive','Protect eyes and follow glue clamp and cure times.','shield']],
 safety:['Practise on non-structural scrap. Do not apply this lesson to seats, ladders, suspended shelves or safety-critical joinery.','Clamp the work, tie back hair, remove jewellery and keep loose clothing or gloves away from rotating tools. Use eye protection and control dust.','Switch off and remove power before changing a bit. Confirm screw length against both pieces so the tip cannot project. Keep hands away from the drilling path.'],
 video:video('3dI2cjUShNg','See timber joinery demonstrated','Matt Estlea’s Woodworking School'),
 sources:[['Matt Estlea: free woodworking course','https://mattestlea.com/pages/free-online-woodworking-school'],['Electrical Safety First: drills','https://www.electricalsafetyfirst.org.uk/safety-advice/products-and-appliances/diy-tools/drills/'],['Kreg: what is a butt joint?','https://learn.kregtool.com/learn/what-is-a-butt-joint/']],
 steps:[['Dry-fit and square','Overlap two pre-cut pieces or set them in a simple butt joint. Mark the faces, fixing position and sensible edge clearance.'],['Match screw and drill sizes','Use screws with enough thread purchase in the second piece but no protruding tip. Check the maker’s sizing guidance and test on scrap of the same timber.'],['Clamp and drill','Use a backing piece if helpful. Drill the pilot in the receiving timber. Drill clearance in the first piece where needed, and countersink shallowly only for a matching head.'],['Drive gently','Clamp again with the joint square. Keep the bit aligned and use a low clutch setting. Stop with the head flush rather than burying it.'],['Check the joint','Look for gaps, splits, movement or a sharp tip. If using compatible glue for a suitable joint, apply it to clean mating faces and respect clamp and cure times.']],
 trouble:[['The pieces won’t pull together','The first piece may be binding on the threads, or the joint was not clamped.','Check clearance and dry fit before driving again.'],['Timber splits','The fixing is too close to an edge, or the pilot is too small.','Stop, use fresh material and revise the layout or pilot size.'],['The head is chewed up','The bit does not fit or is slipping under too much torque.','Use a fresh screw, a matching bit and a lower setting.']],
 practice:['Mark and drill a pilot, a clearance hole and a shallow countersink on a practice joint.','Check the sample for square, a flush head and no sharp projection.'],
 quiz:[
  q('Where does the pilot hole normally guide the screw?',['In the receiving timber','In the screwdriver bit','Only in the screw head'],0,['It guides the screw while leaving wood for the threads.','The driver bit applies turning force.','The head is seated by the appropriate recess.']),
  q('What is the purpose of a clearance hole in the first piece?',['To make the first piece thicker','To stop the first piece binding on the screw threads','To hide a cracked joint'],1,['A hole does not add thickness.','Clearance allows the screw to draw the pieces together.','Cracked timber should not be hidden.']),
  q('When should you countersink?',['For every rounded head','When it will increase the screw length','When a matching flat head needs to sit flush'],2,['A round head is not designed to sit in a cone.','Countersinking removes wood; it does not lengthen the screw.','The recess matches the tapered head.']),
  q('How should practice timber be held while drilling?',['Clamped securely','Held in the free hand','Balanced loosely on a knee'],0,['Clamps keep hands out of the drill path.','The piece can spin or slip.','An unstable support is unsafe.']),
  q('Is a plain glued end-grain butt joint a suitable lesson project for a loaded seat?',['Yes, if painted','No, keep this practice non-loadbearing','Yes, if it looks square'],1,['Paint does not make a structural joint.','Safety-critical joinery needs a suitable design and expertise.','Square does not prove adequate strength.'])
 ]
}];

export const switchesLesson={
 id:'switches-dimmers',title:'Plan a light switch or LED dimmer upgrade',icon:'switch',medal:'Lighting Planner',time:25,difficulty:'Beginner',
 intro:'Work out what a replacement wall switch or dimmer must match. Gather the information a registered electrician needs, then check the fitted dimmer using its normal controls.',
 principles:[
  'A switch turns a light group on or off. A dimmer must work with the lamp or integrated driver. “LED” alone does not mean dimmable or compatible.',
  'A gang is an individual control on a plate. A two-way arrangement lets two positions control one light group, such as at the top and bottom of the stairs.',
  'Add the actual LED watts per group, not the incandescent-equivalent figure. Check the maker’s minimum, maximum, lamp count and compatible lamp or driver, and have the installer confirm the switching arrangement.'
 ],
 diagram:['Lamp group and driver','Actual LED watts','Control locations','Compatible external control'],
 tools:[['Notebook or phone','Draw a map and photograph intact faceplates from outside.','book'],['Lamp packaging or fixture instructions','Check dimmable marking, model and actual watts.','part'],['Dimmer data sheet and user guide','Compare LED load, lamp count and supported controls.','switch']],
 safety:[
  'Do not open a switch, remove a light fitting, test wiring or install fixed wiring for this lesson. A wall switch being off does not make its wires safe.',
  'Use a registered electrician to confirm suitability and install and test the accessory. Wiring, earthing, back-box depth and rules vary. The linked Part P guidance applies in England.',
  'Stop using a hot, discoloured or crackling switch, or one that smells burnt or trips the circuit. Do not handle it. Switch off the affected circuit only if safe to do so and call an electrician. If there is smoke or fire, get out and call 999.'
 ],
 video:video('Id1E2hQpX-w','Programming a professionally fitted V-Pro using its normal control','Varilight'),
 sources:[['Electrical Safety First: DIY and fixed electrics','https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/diy-ers/'],['Varilight: LED compatibility','https://www.varilight.co.uk/dimmers/compatibility-v-pro.php'],['Varilight: post-installation settings','https://www.varilight.co.uk/technical-section/set-up-your-dimmer.php'],['GOV.UK: competent person schemes','https://www.gov.uk/building-regulations-approval/use-a-competent-person-scheme'],['GOV.UK: Approved Document P (England)','https://www.gov.uk/government/publications/electrical-safety-approved-document-p']],
 steps:[
  ['Map the existing controls','Use only intact switches normally. Record what each button controls and which other locations operate the same group. Do not open anything.'],
  ['Identify the lamps','Read packaging, the model on a receipt, instructions or readily visible labels. Record the exact model, actual watts and dimmable marking. If you cannot identify it externally, leave that to the installer.'],
  ['Compare compatibility','For four 6 W lamps, the actual load is 24 W. Check the proposed dimmer’s LED load and lamp-count ratings, driver compatibility and supported control arrangement. Ask the installer before buying.'],
  ['Brief the installer','Explain where you want on/off or dimming control. Ask the electrician to confirm the plate, earthing, wall box, switching arrangement and compatibility before fitting.'],
  ['Check normal operation after fitting','Use the intended controls at low, medium and high brightness and test other switch positions. Only adjust a minimum brightness setting through the outside control if the exact model’s user guide says how.']
 ],
 trouble:[
  ['Flicker only at the lowest setting','The minimum may be below the lamp’s stable range.','Follow the exact model’s external setting instructions, if supported, or ask the installer.'],
  ['Flicker across the range or poor start-up','The load, driver, lamp or dimmer may not be compatible.','Note the models and symptoms for the installer; do not open the plate.'],
  ['Works from only one position','The two-way setup may not be supported or correctly installed.','Ask the electrician to check both positions.'],
  ['Crackling, excessive heat or trips','There may be a fault rather than a setting issue.','Stop using the switch and call an electrician.']
 ],
 practice:['Map one intact light group from the outside and count independent controls and control positions.','Write a short installer brief: location, lamp model and actual watts, other switch positions, and where you want to dim.'],
 quiz:[
  q('Four 6 W LEDs share a control. What is the total actual load?',['240 W based on light output','24 W, plus any separate driver requirements','6 W'],1,['Equivalent wattage describes light output.','Add the actual ratings and check lamp-count and driver limits.','That counts only one lamp.']),
  q('One landing light is controlled from two floors. What should you record?',['Two gangs','Only one control location','Two control locations for one light group'],2,['Gang counts independent controls on a plate.','Both locations matter.','The electrician needs a compatible two-way setup.']),
  q('The lamp says non-dimmable. What next?',['Keep on/off or choose a compatible dimmable lamp or driver and dimmer','Buy any high-wattage dimmer','Keep a dimmer permanently on full'],0,['The lamp or driver must support the dimmer.','Capacity does not prove compatibility.','Full brightness does not make a non-dimmable lamp suitable.']),
  q('A correctly fitted lamp flickers only at minimum. What is a safe check?',['Tighten wires behind the plate','Check the exact model’s external minimum setting','Replace the circuit breaker'],1,['The lesson does not involve opening fixed wiring.','The maker may allow an adjustment from the front. If it persists, ask the installer.','Changing a breaker does not resolve compatibility.']),
  q('A switch smells burnt and crackles. What now?',['Keep testing','Take the plate off','Stop using it and call a registered electrician'],2,['This can be a fault warning.','Do not open or handle a damaged switch.','Stop using it. If there is smoke or fire, leave and call 999.'])
 ]
};
