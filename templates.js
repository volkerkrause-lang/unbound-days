// Built-in planner catalogue. IDs and definitions remain stable for saved notebooks.
export const plannerTemplates = [
  {
    id: 'gym',
    title: 'Plan a gym workout: exercises, sets and cardio',
    summary: 'Build strength sets and cardio intervals, record your training and reuse routines.',
    sections: [],
    columns: ['Exercise', 'Load / time', 'Reps / settings', 'Notes'],
    group: 'plan',
  },
  {
    id: 'pack-go',
    title: 'Packing List',
    summary: 'Choose your dates, travellers and activities, then tap the items you want to pack.',
    sections: [],
    columns: ['Item', 'Quantity', 'Traveller', 'Bag'],
    group: 'plan',
  },
  {
    id: 'holiday',
    title: 'Plan a holiday: itinerary, travel and bookings',
    summary: 'Bring the journey, packing and practical details together.',
    sections: [
      {
        title: 'The kind of trip',
        guide:
          'Where, when, who and why? Set a total budget and name what each traveller most wants.',
      },
      {
        title: 'Route & transport',
        guide:
          'Record each leg, departure and arrival times, transfers and a fallback. Note local time zones.',
      },
      {
        title: 'Bookings & essentials',
        guide:
          'Accommodation addresses, booking references, contact numbers, entry requirements and insurance contact. Do not store passwords or payment card details.',
      },
      {
        title: 'Packing inventory',
        guide:
          'Group clothing, documents, equipment and everyday essentials. Mark packed items with a tick; separate what to buy or borrow.',
      },
      {
        title: 'Before departure',
        guide:
          'What needs booking, checking or arranging at home? Give each action an owner and a deadline.',
      },
    ],
    columns: ['Day / date', 'Place / activity', 'Time / transport', 'Booking / alternative'],
    group: 'plan',
  },
  {
    id: 'celebration',
    title: 'Plan a celebration: guests, food and arrangements',
    summary: 'Plan a birthday, anniversary or gathering without last-minute panic.',
    sections: [
      {
        title: 'What matters',
        guide:
          'Who is it for? Choose the feel, guest count, date and spending limit. Identify the one thing that would make it special.',
      },
      {
        title: 'Guests & invitations',
        guide:
          'Who to invite, who has replied, accessibility needs and dietary requirements? Set an RSVP date.',
      },
      {
        title: 'Venue, food & atmosphere',
        guide:
          'List venue, menu, music, decorations and equipment. Separate essential choices from extras.',
      },
      {
        title: 'Shopping & responsibilities',
        guide:
          'What to buy, prepare or delegate? Include quantities, cost estimates and named helpers.',
      },
      {
        title: 'Fallback & finish',
        guide: 'Plan for weather, cancellations, clean-up and getting guests home.',
      },
    ],
    columns: ['When', 'What happens', 'Who owns it', 'What is needed'],
    group: 'plan',
  },
  {
    id: 'project',
    title: 'Plan a personal project: milestones and next steps',
    summary: 'Turn an outcome into manageable milestones.',
    sections: [
      {
        title: 'Outcome & boundaries',
        guide:
          'What will be different when this is done? Write a visible definition of done and what is outside the project.',
      },
      {
        title: 'Milestones',
        guide:
          'Work backwards from the target date. Identify dependencies and the smallest useful first result.',
      },
      {
        title: 'Resources',
        guide:
          'Estimate time, money, skills and support. State what you can realistically commit each week.',
      },
      {
        title: 'Risks & decisions',
        guide: 'What could delay progress? Give each risk an early warning and a response.',
      },
      {
        title: 'First move',
        guide:
          'Choose an action you can actually start. Name the next review date and evidence of progress.',
      },
    ],
    columns: ['Milestone / action', 'Owner', 'Due date', 'Dependency / progress'],
    group: 'plan',
  },
  {
    id: 'move',
    title: 'Plan a house move: packing, services and moving day',
    summary: 'Coordinate the move, addresses and first night.',
    sections: [
      {
        title: 'Move outline',
        guide: 'Current and new address, key dates, access times, budget and who is helping.',
      },
      {
        title: 'Sort & pack',
        guide:
          'Group by room. Decide keep, donate or dispose. Label boxes by destination and essential contents.',
      },
      {
        title: 'Services & notices',
        guide:
          'List utilities, internet, address changes, keys, inventories and any notice deadlines.',
      },
      {
        title: 'Moving day',
        guide: 'Record removals contacts, parking, lifts, loading order and handover arrangements.',
      },
      {
        title: 'First night & settling in',
        guide:
          'Pack an essentials bag. Decide the first rooms to make usable and checks needed on arrival.',
      },
    ],
    columns: ['Item / service', 'Action', 'Date', 'Owner / reference'],
    group: 'plan',
  },
  {
    id: 'moving-planner',
    title: 'Moving Planner: plan, pack, move and settle in',
    summary:
      'A complete move plan with a dated timeline, rooms, searchable boxes, moving-day run sheet, services and budget.',
    sections: [],
    columns: [],
    group: 'plan',
  },
  {
    id: 'home-improvement',
    title: 'Plan a home repair or renovation',
    summary: 'Scope a repair or renovation before committing.',
    sections: [
      {
        title: 'Problem & result',
        guide: 'Describe the problem and desired result. Record measurements and constraints.',
      },
      {
        title: 'Options & estimates',
        guide: 'Compare scope, materials, quotes, timings and what each quote excludes.',
      },
      {
        title: 'Preparation',
        guide: 'What approvals, access, protection, tools or professional help are needed?',
      },
      {
        title: 'Work sequence',
        guide: 'Order tasks around dependencies, deliveries and disruption to everyday routines.',
      },
      {
        title: 'Completion checks',
        guide:
          'Define how you will inspect the result, record guarantees and handle outstanding work.',
      },
    ],
    columns: ['Task / purchase', 'Cost estimate', 'Date / dependency', 'Completion check'],
    group: 'plan',
  },
  {
    id: 'meal-week',
    title: 'Meal & Recipe Planner',
    summary: 'Discover recipes, build your cookbook, plan meals and create a shopping list.',
    sections: [
      {
        title: 'People & week',
        guide: 'Who is eating, what dietary needs apply and which evenings are busy?',
      },
      {
        title: 'Use what you have',
        guide: 'Check fridge, freezer and cupboards first. List food that needs using soon.',
      },
      {
        title: 'Meals & alternatives',
        guide:
          'Choose simple meals, leftovers and one quick backup. Match cooking effort to available time.',
      },
      {
        title: 'Shopping & preparation',
        guide:
          'Group ingredients by shop section. Note quantities and preparation you can combine.',
      },
      {
        title: 'Review',
        guide: 'What was eaten, wasted or too ambitious? Keep meals worth repeating.',
      },
    ],
    columns: ['Day', 'Meal', 'Ingredients to buy', 'Prep / leftovers'],
    group: 'plan',
  },
  {
    id: 'learning-plan',
    title: 'Plan what to learn and when to study',
    summary: 'Give a subject a route from study to application.',
    sections: [
      {
        title: 'Learning outcome',
        guide:
          'What do you want to be able to explain or do? Choose a useful way to demonstrate it.',
      },
      {
        title: 'Starting point',
        guide: 'What do you know already and where are the gaps? Identify prerequisites.',
      },
      {
        title: 'Sources & practice',
        guide:
          'Choose a small set of resources. Pair reading or watching with recall, exercises or hands-on practice.',
      },
      {
        title: 'Study rhythm',
        guide:
          'Choose realistic sessions and checkpoints. Leave room to revisit difficult material.',
      },
      {
        title: 'Demonstration & review',
        guide:
          'How will you test understanding and apply it? Change the plan if the method is not helping.',
      },
    ],
    columns: ['Topic / skill', 'Resource', 'Practice / assessment', 'Target date'],
    group: 'plan',
  },
  {
    id: 'presentation',
    title: 'Prepare a talk or teaching session',
    summary: 'Design the audience experience and delivery.',
    sections: [
      {
        title: 'Audience & purpose',
        guide: 'Who is attending, what do they know and what should they take away?',
      },
      {
        title: 'Core message',
        guide:
          'Write one main message and three supporting points. Cut anything that does not serve them.',
      },
      {
        title: 'Structure & interaction',
        guide:
          'Plan opening, explanation, examples, questions and closing within the time available.',
      },
      {
        title: 'Preparation & rehearsal',
        guide:
          'List materials, references, equipment and rehearsal dates. Test difficult transitions.',
      },
      {
        title: 'On the day',
        guide:
          'Confirm venue or link, timing, accessibility, technical backup and how to gather feedback.',
      },
    ],
    columns: ['Segment', 'Minutes', 'Example / activity', 'Material needed'],
    group: 'plan',
  },
  {
    id: 'conference',
    title: 'Plan conference or course attendance',
    summary: 'Prepare attendance and turn learning into useful follow-up.',
    sections: [
      {
        title: 'Purpose',
        guide: 'Why attend and which sessions or skills matter most? Set a realistic budget.',
      },
      {
        title: 'Registration & travel',
        guide:
          'Record booking deadlines, location, transport, accommodation and claim requirements.',
      },
      {
        title: 'People & questions',
        guide: 'Who would you like to meet? Prepare specific questions and introductions.',
      },
      {
        title: 'Session choices',
        guide: 'Select priorities and alternatives. Leave breaks rather than filling every minute.',
      },
      {
        title: 'Afterwards',
        guide: 'What will you apply, share or revisit? Give follow-up actions dates.',
      },
    ],
    columns: ['Session / contact', 'When / where', 'Question / purpose', 'Follow-up'],
    group: 'plan',
  },
  {
    id: 'weekend',
    title: 'Plan a day out or weekend activities',
    summary: 'Make enjoyable plans with room to adapt.',
    sections: [
      {
        title: 'What everyone wants',
        guide: 'Who is coming? Ask for one preference each and choose the main purpose.',
      },
      {
        title: 'Options & budget',
        guide: 'Compare travel time, cost, opening arrangements and accessibility before choosing.',
      },
      { title: 'Getting there', guide: 'Plan route, meeting point, tickets and return journey.' },
      { title: 'Bring & prepare', guide: 'List food, clothing, equipment and anything to book.' },
      {
        title: 'Alternative',
        guide: 'Choose an indoor or low-energy backup and a simple cancellation decision.',
      },
    ],
    columns: ['Time', 'Activity / place', 'Cost / booking', 'Alternative'],
    group: 'plan',
  },
  {
    id: 'family-event',
    title: 'Plan a family visit or reunion',
    summary: 'Coordinate people and practical needs.',
    sections: [
      {
        title: 'Who & why',
        guide: 'Participants, occasion, dates and what would make the visit enjoyable.',
      },
      {
        title: 'Travel & sleeping',
        guide: 'Record arrival times, transport, sleeping arrangements and who needs help.',
      },
      {
        title: 'Meals & needs',
        guide: 'Dietary needs, accessibility, quiet time, children and shared responsibilities.',
      },
      {
        title: 'Shared activities',
        guide: 'Choose a few agreed activities with free time between them.',
      },
      {
        title: 'Communication',
        guide: 'Who sends updates? Record key contacts and agree how changes will be handled.',
      },
    ],
    columns: ['Person / household', 'Arrival / departure', 'Accommodation', 'Contribution / needs'],
    group: 'plan',
  },
  {
    id: 'purchase',
    title: 'Compare options before a major purchase',
    summary: 'Make a deliberate choice and prepare the practical steps.',
    sections: [
      {
        title: 'Need & limits',
        guide:
          'What problem must this solve? Set a budget and distinguish must-haves from nice-to-haves.',
      },
      {
        title: 'Compare candidates',
        guide:
          'Use the same criteria for each option. Include running costs, size and compatibility.',
      },
      {
        title: 'Check evidence',
        guide: 'Record sources, uncertainties, guarantees and return conditions to verify.',
      },
      {
        title: 'Timing & setup',
        guide:
          'When is it needed? Plan delivery, installation, learning and disposal of the old item.',
      },
      {
        title: 'Decision',
        guide:
          'Write your reason, remaining questions and a date to decide. Leave room to choose not to buy.',
      },
    ],
    columns: ['Option', 'Total cost', 'Meets essentials?', 'Trade-off / evidence'],
    group: 'plan',
  },
  {
    id: 'garden',
    title: 'Plan a garden or balcony project',
    summary: 'Match planting and maintenance to the space.',
    sections: [
      {
        title: 'Space & conditions',
        guide:
          'Light, wind, temperature, measurements, water access and weight or building restrictions.',
      },
      {
        title: 'Desired result',
        guide: 'Choose the feel, useful plants and how much maintenance you can manage.',
      },
      {
        title: 'Plants & containers',
        guide: 'List suitable plants, containers, drainage, growing medium and spacing to check.',
      },
      {
        title: 'Work & budget',
        guide:
          'Sequence preparation, purchases and planting. Record estimated costs and seasonal timing.',
      },
      {
        title: 'Care plan',
        guide:
          'Plan watering, feeding, pruning and observations. Decide what to change if plants struggle.',
      },
    ],
    columns: ['Plant / item', 'Location / quantity', 'Planting / care timing', 'Cost / notes'],
    group: 'plan',
  },
  {
    id: 'fitness-project',
    title: 'Set fitness goals and a weekly training schedule',
    summary: 'Build a sustainable activity plan around everyday life.',
    sections: [
      {
        title: 'Purpose & starting point',
        guide:
          'What would you like to improve and what can you comfortably do now? Record constraints.',
      },
      {
        title: 'Activities you enjoy',
        guide: 'Choose realistic activities and accessible places. Include an easier alternative.',
      },
      {
        title: 'Weekly pattern',
        guide:
          'Fit activity around commitments, recovery and rest. Increase gradually as appropriate.',
      },
      {
        title: 'Preparation',
        guide: 'What equipment, bookings, travel or professional advice do you need?',
      },
      {
        title: 'Review',
        guide:
          'Track how it feels and whether it fits your life. Adjust for discomfort, fatigue or changing circumstances.',
      },
    ],
    columns: ['Day / session', 'Activity', 'Duration / effort', 'Alternative / reflection'],
    group: 'plan',
  },
  {
    id: 'creative',
    title: 'Plan a creative project',
    summary: 'Move from inspiration to a finished piece.',
    sections: [
      {
        title: 'Idea & intention',
        guide: 'What are you making, for whom and what should it express?',
      },
      {
        title: 'References & experiments',
        guide: 'List inspiration and small experiments before committing to a direction.',
      },
      {
        title: 'Materials & constraints',
        guide: 'Tools, skills, budget, space and time. Identify anything to learn or borrow.',
      },
      { title: 'Stages', guide: 'Break the work into draft, development, feedback and finishing.' },
      {
        title: 'Finish & share',
        guide: 'Define done, decide how to present or store it and choose a review point.',
      },
    ],
    columns: ['Stage / experiment', 'Materials', 'Target date', 'Result / next adjustment'],
    group: 'plan',
  },
  {
    id: 'household-budget',
    title: 'Budget Planner',
    summary: 'Plan income, spending, bills and savings in one private monthly view.',
    sections: [
      {
        title: 'Period & purpose',
        guide: 'Choose the period and what this budget should help you decide.',
      },
      {
        title: 'Income & fixed commitments',
        guide: 'Record expected income and regular commitments with dates. Mark estimates clearly.',
      },
      {
        title: 'Variable spending',
        guide: 'List everyday spending categories and realistic allowances.',
      },
      {
        title: 'Upcoming costs & buffer',
        guide: 'Include irregular bills and planned purchases. Decide a buffer and what can wait.',
      },
      {
        title: 'Balance & review',
        guide: 'Compare expected income with total costs. Identify actions and a regular check-in.',
      },
    ],
    columns: ['Category / item', 'Expected amount', 'Actual amount', 'Due date / action'],
    group: 'plan',
  },
  {
    id: 'volunteer',
    title: 'Organise a community or volunteer event',
    summary: 'Give a shared event clear roles and logistics.',
    sections: [
      {
        title: 'Purpose & scope',
        guide: 'Who benefits, what is the outcome and how large should the event be?',
      },
      {
        title: 'People & responsibilities',
        guide: 'List organisers, volunteers, role owners and decision contacts.',
      },
      {
        title: 'Venue & arrangements',
        guide: 'Access, permissions to check, equipment, refreshments and accessibility.',
      },
      {
        title: 'Communications & resources',
        guide: 'Plan invitations, publicity, costs and supplies with deadlines.',
      },
      {
        title: 'Contingencies & close',
        guide: 'Prepare for weather, absence or low turnout, then clean-up and feedback.',
      },
    ],
    columns: ['Task / role', 'Owner', 'Deadline', 'Resources / backup'],
    group: 'plan',
  },
  {
    id: 'job-change',
    title: 'Plan a job change or career move',
    summary: 'Prepare an application, new role or career change.',
    sections: [
      {
        title: 'Direction',
        guide:
          'What would you like from the next step? Identify essential conditions and compromises.',
      },
      {
        title: 'Evidence & gaps',
        guide: 'Map experience to requirements and note skills or information to develop.',
      },
      {
        title: 'Options & contacts',
        guide: 'List roles, organisations, people to speak with and questions to ask.',
      },
      {
        title: 'Applications & preparation',
        guide: 'Plan CV, examples, references, deadlines and interview practice.',
      },
      {
        title: 'Decision & transition',
        guide:
          'Compare actual offers or options, notice requirements and practical arrangements before committing.',
      },
    ],
    columns: ['Opportunity / action', 'Deadline', 'Evidence / contact', 'Status / next step'],
    group: 'plan',
  },
  {
    id: 'busy-period',
    title: 'Plan your workload during a busy period',
    summary: 'Prepare for a demanding week, examination or deadline.',
    sections: [
      {
        title: 'Dates & non-negotiables',
        guide: 'What must happen and when? Separate fixed commitments from movable work.',
      },
      {
        title: 'Capacity',
        guide: 'Estimate usable time honestly, including travel, breaks and recovery.',
      },
      {
        title: 'Reduce & delegate',
        guide: 'What can be postponed, simplified or shared? Name who to ask.',
      },
      {
        title: 'Prepare ahead',
        guide:
          'List food, materials, transport and small tasks to arrange before the period starts.',
      },
      {
        title: 'Fallback & recovery',
        guide: 'What is the minimum workable plan if something slips? Make space afterwards.',
      },
    ],
    columns: ['Commitment', 'Date / time', 'Preparation', 'Owner / fallback'],
    group: 'plan',
  },
  {
    id: 'season',
    title: 'Plan goals for the coming year',
    summary: 'Choose a direction and make space for it.',
    sections: [
      {
        title: 'What matters now',
        guide: 'Which areas of life deserve attention this season? Choose a few priorities.',
      },
      {
        title: 'What to keep & change',
        guide: 'Look back at what worked, what drained you and what you want to stop.',
      },
      {
        title: 'Desired outcomes',
        guide: 'Describe a useful result for each priority, with a realistic timeframe.',
      },
      {
        title: 'Commitments & capacity',
        guide: 'Map known events, costs and available time. Avoid overloading one period.',
      },
      {
        title: 'First steps & review',
        guide:
          'Choose the smallest next actions and dates to check whether the direction still fits.',
      },
    ],
    columns: ['Priority', 'Desired result', 'First action', 'Review date'],
    group: 'plan',
  },
  {
    id: 'normal-day',
    title: 'Review your whole day and improve your routine',
    summary: 'Walk through your day and remove avoidable friction.',
    sections: [
      {
        title: 'Your real day',
        guide:
          'Choose a typical workday or day off. Record what actually happens, from waking to bedtime, including travel, interruptions and waiting.',
      },
      {
        title: 'Where it gets difficult',
        guide:
          'Mark repeated decisions, searching, rushing and tasks that expand. Ask whether the cause is timing, preparation, tools or expectations.',
      },
      {
        title: 'Simplify the sequence',
        guide:
          'Can you remove a step, prepare earlier, group similar tasks, change the order or ask for help? Keep what makes the day enjoyable.',
      },
      {
        title: 'One small experiment',
        guide:
          'Try one change for a week: pack your bag the night before, put essentials by the door or use one short admin slot. Describe exactly when and how.',
      },
      {
        title: 'Check the result',
        guide:
          'Did the change reduce effort or stress? What did it cost in time elsewhere? Keep, adapt or abandon it after a review.',
      },
    ],
    columns: [
      'Time / part of day',
      'What happens',
      'Friction / time spent',
      'Possible improvement',
    ],
    group: 'organise',
  },
  {
    id: 'morning',
    title: 'Review your morning routine',
    summary: 'Reduce decisions and rushing at the start of the day.',
    sections: [
      {
        title: 'Start & finish',
        guide: 'What time must you leave or begin work? What genuinely needs doing first?',
      },
      {
        title: 'Current sequence',
        guide:
          'List waking, washing, food, medications if relevant, packing and travel. Use actual timings.',
      },
      {
        title: 'Prepare earlier',
        guide:
          'What can be ready the evening before? Clothes, breakfast ingredients and a charged device are examples.',
      },
      {
        title: 'Minimum morning',
        guide:
          'Choose a shorter routine for late starts. Remove optional jobs that create bottlenecks.',
      },
      {
        title: 'Trial & review',
        guide:
          'Try the sequence for several days. Check whether it feels calmer and adjust timings.',
      },
    ],
    columns: ['Step', 'Usual time needed', 'Prepare ahead?', 'New order / cue'],
    group: 'organise',
  },
  {
    id: 'evening',
    title: 'Review your evening routine',
    summary: 'Close the day without creating another long checklist.',
    sections: [
      {
        title: 'What helps tomorrow',
        guide: 'Name three preparations that prevent morning friction.',
      },
      {
        title: 'Loose ends',
        guide:
          'Capture unfinished thoughts in one place. Decide what can wait rather than solving everything tonight.',
      },
      {
        title: 'Practical reset',
        guide: 'Choose a brief reset of bag, kitchen or workspace. Set a realistic stopping time.',
      },
      {
        title: 'Wind-down',
        guide: 'What helps you slow down? Choose cues that fit your household and preferences.',
      },
      {
        title: 'Keep it manageable',
        guide: 'Define the smallest version for tired evenings and review what is actually useful.',
      },
    ],
    columns: ['Preparation', 'When / cue', 'Minutes', 'Minimum version'],
    group: 'organise',
  },
  {
    id: 'weekly-reset',
    title: 'Plan the week ahead and clear unfinished tasks',
    summary: 'Clear loose ends and make a realistic week.',
    sections: [
      {
        title: 'Collect',
        guide: 'Gather loose notes, unfinished tasks and commitments into one place.',
      },
      {
        title: 'Look back',
        guide: 'What was finished, carried over or no longer necessary? Remove stale obligations.',
      },
      {
        title: 'Look ahead',
        guide: 'Check appointments, travel, deadlines and preparation across the coming week.',
      },
      {
        title: 'Choose priorities',
        guide:
          'Select a small number of meaningful outcomes. Check actual capacity before assigning dates.',
      },
      {
        title: 'Close the reset',
        guide: 'Choose next actions, ask for help where needed and leave unscheduled space.',
      },
    ],
    columns: ['Loose end / commitment', 'Decision', 'Next action', 'When / owner'],
    group: 'organise',
  },
  {
    id: 'time-audit',
    title: 'Track where your time goes',
    summary: 'Find where time goes before changing the timetable.',
    sections: [
      {
        title: 'What to observe',
        guide: 'Choose a representative few days and a simple recording method.',
      },
      {
        title: 'Actual use',
        guide:
          'Record activities, transitions, interruptions and waiting without judging yourself.',
      },
      {
        title: 'Patterns',
        guide:
          'Which tasks take longer than expected? Distinguish unavoidable time from avoidable friction.',
      },
      {
        title: 'Change one thing',
        guide:
          'Try batching, removing a low-value step, reducing switching or reserving a focused slot.',
      },
      {
        title: 'Check the trade-off',
        guide:
          'Did the change free useful time or merely move work elsewhere? Compare after a week.',
      },
    ],
    columns: ['Activity / time block', 'Duration', 'Purpose / energy', 'Keep / change'],
    group: 'organise',
  },
  {
    id: 'energy',
    title: 'Balance your workload with your energy',
    summary: 'Match demanding work to realistic capacity.',
    sections: [
      {
        title: 'Your patterns',
        guide: 'When do you tend to feel alert or depleted? Observe several ordinary days.',
      },
      {
        title: 'Demands',
        guide: 'Separate tasks needing concentration from quick routine jobs and social demands.',
      },
      {
        title: 'Recovery & constraints',
        guide: 'Include breaks, travel, sleep opportunities and obligations that you cannot move.',
      },
      {
        title: 'Better fit',
        guide: 'Move one demanding task to a better slot or reduce what surrounds it.',
      },
      {
        title: 'Review',
        guide:
          'Check whether the arrangement is sustainable. Persistent or unexplained symptoms deserve appropriate attention.',
      },
    ],
    columns: ['Time / situation', 'Energy observed', 'Task demand', 'Adjustment'],
    group: 'organise',
  },
  {
    id: 'task-triage',
    title: 'Sort tasks and choose what to do first',
    summary: 'Decide what deserves action and what can leave the list.',
    sections: [
      {
        title: 'Capture everything',
        guide: 'List the tasks occupying your attention, including vague commitments.',
      },
      {
        title: 'Clarify',
        guide: 'Rewrite each as a visible action. Split tasks that hide several decisions.',
      },
      {
        title: 'Choose',
        guide:
          'Do, schedule, delegate, defer or drop. Consider consequence and importance, not just urgency.',
      },
      {
        title: 'Waiting & ownership',
        guide: 'Who owns the next move? Record requests and follow-up dates.',
      },
      {
        title: 'Limit active work',
        guide: 'Choose a small set to work on now. Keep the rest parked with a review date.',
      },
    ],
    columns: ['Task', 'Why it matters / deadline', 'Decision', 'Next action / owner'],
    group: 'organise',
  },
  {
    id: 'desk',
    title: 'Organise your desk and workspace',
    summary: 'Give frequently used things a convenient home.',
    sections: [
      {
        title: 'How you work',
        guide: 'What work happens here and what do you reach for most often?',
      },
      {
        title: 'Clear & sort',
        guide: 'Separate active work, supplies, reference items and things that belong elsewhere.',
      },
      {
        title: 'Place by use',
        guide: 'Keep frequent items within easy reach. Give occasional items a labelled home.',
      },
      {
        title: 'Remove recurring friction',
        guide: 'Address cables, lighting, missing supplies or repeated setup tasks.',
      },
      {
        title: 'Maintain',
        guide: 'Choose a short end-of-session reset and a place for incoming papers.',
      },
    ],
    columns: ['Item / area', 'Current problem', 'New home / action', 'Reset cue'],
    group: 'organise',
  },
  {
    id: 'digital',
    title: 'Declutter digital files, apps and notifications',
    summary: 'Make files and devices easier to navigate.',
    sections: [
      {
        title: 'Main frustrations',
        guide:
          'Where do you search, get distracted or duplicate work? Choose one device or folder first.',
      },
      {
        title: 'Keep & organise',
        guide:
          'Use a few meaningful folders and consistent names. Separate current projects from archives.',
      },
      {
        title: 'Notifications',
        guide: 'Decide which notifications need immediate attention and which can wait.',
      },
      {
        title: 'Safety before clearing',
        guide: 'Check copies, access and recovery before deleting or moving important files.',
      },
      {
        title: 'Maintenance',
        guide: 'Choose an inbox for new files and a regular short sorting session.',
      },
    ],
    columns: ['Folder / app', 'Problem', 'Action / naming rule', 'Review date'],
    group: 'organise',
  },
  {
    id: 'email',
    title: 'Organise how you handle emails and messages',
    summary: 'Make communication easier to process and follow up.',
    sections: [
      {
        title: 'What needs attention',
        guide: 'Which senders and situations require a prompt reply? Define what can wait.',
      },
      {
        title: 'Processing slots',
        guide: 'Choose realistic check-in times and an exception for urgent communication.',
      },
      {
        title: 'Decisions',
        guide:
          'Reply, make a task, file, delegate or leave waiting. Avoid rereading without a decision.',
      },
      { title: 'Waiting for replies', guide: 'Record who owes a response and when to follow up.' },
      {
        title: 'Review',
        guide: 'Check missed commitments and unnecessary interruptions. Adjust the routine.',
      },
    ],
    columns: ['Message / person', 'Action needed', 'Deadline', 'Waiting / follow-up'],
    group: 'organise',
  },
  {
    id: 'paperwork',
    title: 'Organise paperwork and important records',
    summary: 'Create a simple route for incoming documents.',
    sections: [
      {
        title: 'Document types',
        guide:
          'Bills, school letters, work records, warranties and personal documents: which need action?',
      },
      {
        title: 'One incoming place',
        guide: 'Choose a physical tray or digital folder and a regular processing time.',
      },
      {
        title: 'Action or reference',
        guide: 'Separate documents needing a next action from those kept for reference.',
      },
      {
        title: 'Find it again',
        guide:
          'Choose clear labels and sensible retention rules to verify. Keep sensitive records secure.',
      },
      {
        title: 'Maintain',
        guide: 'List missing documents, requests and a routine to prevent another pile.',
      },
    ],
    columns: ['Document / category', 'Action or keep', 'Location', 'Deadline / review'],
    group: 'organise',
  },
  {
    id: 'household',
    title: 'Divide household chores and responsibilities',
    summary: 'Make invisible work and ownership clearer.',
    sections: [
      {
        title: 'What needs doing',
        guide: 'Include planning, noticing, shopping and follow-up as well as visible chores.',
      },
      {
        title: 'Current workload',
        guide: 'Who currently does each part? Record frequency and effort without blame.',
      },
      {
        title: 'Agree ownership',
        guide: 'Give a job one clear owner and agree what completion means.',
      },
      {
        title: 'Make it easier',
        guide: 'Simplify standards, share preparation or change the timing where possible.',
      },
      {
        title: 'Review together',
        guide: 'Set a short check-in and a fallback for busy or unwell weeks.',
      },
    ],
    columns: ['Responsibility', 'Frequency', 'Owner / agreed standard', 'Backup / change'],
    group: 'organise',
  },
  {
    id: 'meal-routine',
    title: 'Organise food storage and shopping habits',
    summary: 'Reduce repeated meal decisions and unnecessary shopping.',
    sections: [
      {
        title: 'Current week',
        guide: 'Where do meals become difficult: choosing, shopping, preparation or clearing up?',
      },
      {
        title: 'Reliable defaults',
        guide: 'List easy meals that people actually enjoy and useful pantry or freezer staples.',
      },
      {
        title: 'Shopping system',
        guide: 'Keep one shared list, check stock and choose a practical shopping rhythm.',
      },
      {
        title: 'Preparation',
        guide: 'What can be combined or prepared ahead? Plan how leftovers will be used safely.',
      },
      {
        title: 'Trial',
        guide: 'Try one repeatable routine and review waste, effort and flexibility.',
      },
    ],
    columns: ['Situation / meal', 'Current friction', 'Useful default', 'Preparation / owner'],
    group: 'organise',
  },
  {
    id: 'money-admin',
    title: 'Review bills, subscriptions and renewals',
    summary: 'Bring recurring commitments into one manageable register.',
    sections: [
      {
        title: 'Collect commitments',
        guide: 'List regular bills, subscriptions, renewals and account notices.',
      },
      {
        title: 'Check value',
        guide: 'What do you use? Mark costs or terms that need checking before deciding.',
      },
      {
        title: 'Due dates & actions',
        guide: 'Record payment dates, renewal dates and cancellation notice requirements.',
      },
      {
        title: 'Simplify admin',
        guide: 'Choose one routine for checking statements and keeping references securely.',
      },
      {
        title: 'Follow through',
        guide:
          'Record decisions and confirmation received. Schedule a review for unresolved items.',
      },
    ],
    columns: [
      'Bill / subscription',
      'Amount / frequency',
      'Renewal / notice',
      'Decision / next action',
    ],
    group: 'organise',
  },
  {
    id: 'learning-log',
    title: 'Record learning, reading and what to practise',
    summary: 'Keep the useful part of books, papers and new skills.',
    sections: [
      {
        title: 'What you are learning',
        guide: 'Choose the subjects you care about and why they matter now.',
      },
      {
        title: 'Reading queue',
        guide:
          'Limit what is active. Keep interesting future material separate from current learning.',
      },
      {
        title: 'Capture the takeaway',
        guide: 'Write the idea in your own words, a question it raises and any uncertainty.',
      },
      {
        title: 'Apply or practise',
        guide: 'What will you explain, try or change? Choose one concrete application.',
      },
      {
        title: 'Revisit',
        guide: 'Set a review or practice date. Close items that no longer serve a purpose.',
      },
    ],
    columns: ['Title / subject', 'Status', 'Key takeaway', 'Application / revisit'],
    group: 'organise',
  },
  {
    id: 'habit',
    title: 'Build a habit and track what helps it stick',
    summary: 'Make a small action easy to repeat.',
    sections: [
      {
        title: 'Purpose',
        guide:
          'What would this habit help with? Choose something small enough for an ordinary day.',
      },
      {
        title: 'Cue & action',
        guide: 'After which existing event will you act? Write: after ___, I will ___.',
      },
      {
        title: 'Reduce friction',
        guide:
          'Prepare materials or alter the environment. Remove one barrier before relying on motivation.',
      },
      {
        title: 'Minimum & restart',
        guide: 'Define a tiny version for busy days and what to do after a missed day.',
      },
      {
        title: 'Review',
        guide: 'Track whether the cue works and the action helps. Adjust size or timing.',
      },
    ],
    columns: ['Cue / situation', 'Action', 'Barrier / preparation', 'Minimum version'],
    group: 'organise',
  },
  {
    id: 'procrastination',
    title: 'Break down a task you keep putting off',
    summary: 'Find the obstacle and make the next move smaller.',
    sections: [
      {
        title: 'The avoided thing',
        guide: 'Name the task and why it matters. What feeling appears when you approach it?',
      },
      {
        title: 'Find the obstacle',
        guide:
          'Is the next step unclear, too large, unpleasant, uncertain or dependent on someone else?',
      },
      {
        title: 'Reduce the start',
        guide:
          'Choose a five-minute action with a clear stopping point. Example: open the document and write three headings.',
      },
      {
        title: 'Support',
        guide: 'What information, company, quiet time or permission would make starting easier?',
      },
      {
        title: 'After the attempt',
        guide:
          'Record what happened without judging yourself. Decide the next small move or renegotiate the task.',
      },
    ],
    columns: ['Obstacle', 'What would help', 'Small first action', 'When / result'],
    group: 'organise',
  },
  {
    id: 'decision',
    title: 'Compare options and make a decision',
    summary: 'Sort facts, preferences and unknowns before choosing.',
    sections: [
      {
        title: 'The decision',
        guide:
          'What exactly must be decided and by when? Include doing nothing as an option where realistic.',
      },
      {
        title: 'Criteria',
        guide: 'Choose a few criteria that matter and identify non-negotiables.',
      },
      {
        title: 'Facts & unknowns',
        guide:
          'Separate evidence from assumptions. Decide which missing facts could change the choice.',
      },
      {
        title: 'Compare & choose',
        guide:
          'Describe trade-offs rather than counting features. Consider reversibility and costs of delay.',
      },
      {
        title: 'Next action & review',
        guide: 'Record your reason, the next step and what would justify revisiting it.',
      },
    ],
    columns: ['Option', 'Benefits against criteria', 'Costs / risks', 'Unknowns to check'],
    group: 'organise',
  },
  {
    id: 'boundaries',
    title: 'Review commitments and set boundaries',
    summary: 'Protect time for the things you have chosen.',
    sections: [
      {
        title: 'Current commitments',
        guide: 'List regular demands and promises, including the preparation they require.',
      },
      {
        title: 'Capacity & priorities',
        guide: 'What time and energy remain after essentials? What deserves protected space?',
      },
      {
        title: 'Renegotiate',
        guide: 'What can stop, shrink, move or be shared? Write a specific request.',
      },
      {
        title: 'Useful wording',
        guide: 'Prepare a clear response: I can do ___ by ___; I cannot take on ___ now.',
      },
      {
        title: 'Review',
        guide: 'Check whether the new agreement worked and whether another adjustment is needed.',
      },
    ],
    columns: ['Commitment', 'Real time / effort', 'Keep / change', 'Conversation / deadline'],
    group: 'organise',
  },
  {
    id: 'monthly-review',
    title: 'Review the month and improve your organisation',
    summary: 'Keep useful systems and change those that no longer fit.',
    sections: [
      {
        title: 'What worked',
        guide: 'Which routines saved effort or made life easier? Keep specific examples.',
      },
      {
        title: 'What stayed difficult',
        guide: 'Identify recurring friction, unfinished admin and unrealistic expectations.',
      },
      {
        title: 'Changes ahead',
        guide: 'What dates, costs, work or family demands will affect the next month?',
      },
      {
        title: 'Choose changes',
        guide: 'Pick at most three improvements. Assign each a small next action.',
      },
      {
        title: 'Close & carry forward',
        guide: 'Move unresolved items deliberately, archive completed work and set a review date.',
      },
    ],
    columns: ['Area', 'What happened', 'Keep / change', 'Next step / date'],
    group: 'organise',
  },
];
export const plannerIcons = {
  skills:
    '<path d="M14 5a5 5 0 0 0-5 6.4L3.7 17a2.3 2.3 0 0 0 3.3 3.3l5.6-5.3A5 5 0 0 0 19 9l-3 3-3-3 3-3a5 5 0 0 0-2-1Z"/>',
  surveys: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 16v-3m4 3V8m4 8v-5"/>',
  growth:
    '<path d="M12 21v-7m0 1c-5 0-8-3-8-8 5 0 8 3 8 8Zm0-2c0-5 3-8 8-8 0 5-3 8-8 8Z"/><path d="M5 21h14"/>',
  relationship:
    '<path d="M12 20S3 15 3 9.7C3 7.2 4.8 5 7.6 5c1.8 0 3.3 1 4.4 2.5C13.1 6 14.6 5 16.4 5 19.2 5 21 7.2 21 9.7 21 15 12 20 12 20Z"/><path d="M6.8 10a2.3 2.3 0 0 1 2.3-2.3"/>',
  family:
    '<circle cx="12" cy="7.4" r="2.7"/><path d="M7.5 20v-2a4.5 4.5 0 0 1 9 0v2M3 18.5v-1.2a3.7 3.7 0 0 1 3.1-3.6m14.9 4.8v-1.2a3.7 3.7 0 0 0-3.1-3.6M6.7 5.6a2.3 2.3 0 0 0 0 4.6m10.6-4.6a2.3 2.3 0 0 1 0 4.6"/>',
  travel:
    '<circle cx="12" cy="12" r="8.6"/><path d="m15.9 8.1-2.3 5.5-5.5 2.3 2.3-5.5 5.5-2.3ZM12 3.4v2M20.6 12h-2M12 20.6v-2M3.4 12h2"/>',
  money:
    '<path d="M3 7a2 2 0 0 1 2-2h12v3M5 8h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7m18 4h-5a2 2 0 0 0 0 4h5"/><path d="M16 13h.2"/>',
  home: '<path d="m3 11 9-7 9 7m-2-1v9a1 1 0 0 1-1 1h-4.5v-5h-3v5H6a1 1 0 0 1-1-1v-9m10-3V4.5h3V9"/>',
  cooking: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M18 3c-3 3-4 6-4 10h4m0-10v18"/>',
  health:
    '<path d="M12 20S3.5 15 3.5 9.7a4.6 4.6 0 0 1 8.5-2.5A4.6 4.6 0 0 1 20.5 9.7C20.5 15 12 20 12 20Z"/><path d="M5.4 12h4.3l1.5-2.5 1.7 5 1.3-2.5h4.4"/>',
  work: '<rect x="3.5" y="8" width="17" height="11.5" rx="2"/><path d="M8.5 8V6.5A1.5 1.5 0 0 1 10 5h4a1.5 1.5 0 0 1 1.5 1.5V8m-12 4.5c5 2.3 12 2.3 17 0M11 14h2v2h-2Z"/>',
  learning:
    '<path d="M12 6.4C9.6 4.5 6.9 4.3 3.5 5.3v13.2c3.4-1 6.1-.8 8.5 1.1 2.4-1.9 5.1-2.1 8.5-1.1V5.3c-3.4-1-6.1-.8-8.5 1.1Zm0 0v13.2M6.4 9h2.8m6 0H18M6.4 12h2.8m6 0H18"/>',
};
export const plannerCatalogueTools = {
  'reading-room': {title:'Reading Room',summary:'Your personal bookshelf: schedule e-books and audiobooks, keep progress and continue where you left off.',mode:'reading-room',search:'reading audiobook kindle audible spotify apple books google play books libby library book chapter listen novel ebook',picture:'./assets/planner-art/reading-room.webp?art=20261230'},
  meditation: {title:'Meditation', summary:'A quiet space for guided practice, beginner lessons, breathing and mindful routines.', mode:'meditation', search:'mindfulness meditate breathing calm focus wellbeing quiet meditation timer relaxing guided body scan',picture:'./assets/planner-art/meditation.webp?art=20261230'},
  nightfall: {title:'Nightfall', summary:'Sleep stories, soothing soundscapes and a gentle evening routine.', mode:'nightfall', search:'sleep bedtime rest relaxation sound rain meditation stories night no stress',picture:'./assets/planner-art/nightfall.webp'},
  diary: { title:'Diary', summary:'A personal journal for memories, intentions, reflections and photos.', mode:'diary', search:'journal diary memories writing reflection daily notes mood gratitude' },
  verdant: {
    title: 'Plant by Plant',
    summary: 'Identify plants, explore rescue plans and build a personal garden care diary.',
    mode: 'verdant',
    icon: 'home-improvement',
    search: 'verdant plant garden leaf watering flower houseplant diagnosis repot horticulture photo journal',
  },
  'savings-finder': {
    title: 'Savings Finder',
    summary: 'Find freebies, discounts, entitlements and reputable paid research.',
    mode: 'savings',
    icon: 'household-budget',
    search:
      'NHS Blue Light Asda student pension age Freecycle benefits free tickets paid product testing money savings deals',
  },
  'diy-workshop': {
    title: 'DIY Workshop',
    summary:
      'Learn home repairs, wood finishing and furniture skills, with videos, quick checks and chapter medals.',
    mode: 'diy',
    icon: 'home-improvement',
    search: 'DIY do it yourself home skills decorating measuring cupboard repairs workshop',
  },
  'learning-trainer': {
    title: 'Flashcard Studio',
    summary: 'Create flashcards, import a deck and build a study routine that sticks.',
    mode: 'learning',
    icon: 'learning-plan',
    search: 'flashcard deck study spaced repetition memory revision recall import',
  },
  'shopping-list': {
    title: 'Shopping List',
    summary: 'Save a list for later, schedule a shopping day or take it to your supermarket.',
    search: 'grocery groceries shopping supermarket checklist',
    mode: 'shopping',
  },
  'survey-studio': {
    title: 'Open Survey Studio',
    summary: 'Design your questions, preview your survey, share the link and see your responses.',
    search: 'survey surveys questionnaire feedback whatsapp email publish charts results response',
    href: './surveys.html',
    icon: 'survey-studio',
    picture: './assets/planner-art/survey-studio.webp?art=20261230',
  },
  'travel-planner': {
    title: 'Travel Planner',
    summary: 'Plan bookings, itineraries and preparations for a trip.',
    mode: 'travel',
    icon: 'holiday',
    search: 'journey vacation travel holiday booking itinerary',
  },
  'pack-go': {
    title: 'Packing List',
    summary: 'Build a reusable checklist for yourself and your travelling companions.',
    search: 'luggage bags supplies packing holiday trip',
  },
  'household-budget': {
    title: 'Budget Planner',
    summary: 'Track spending, bills, savings and debt repayments.',
    search: 'budget expenses debt credit loan finance money',
  },
  'moving-planner': {
    title: 'Moving Planner',
    summary: 'Organise moving dates, rooms, boxes and the first night in your new home.',
    search: 'relocation house move home checklist',
  },
  'meal-week': {
    title: 'Meal & Recipe Planner',
    summary: 'Keep recipes, meal plans and shopping together.',
    mode: 'meals',
    search: 'food cooking nutrition meal recipe shopping health',
  },
  gym: {
    title: 'Gym Workout Planner',
    summary: 'Plan workouts, record sets and cardio, and reuse routines.',
    search: 'fitness exercise gym workout training',
  },
};
// The catalogue is the single source of available applications. The older
// form definitions remain intact for recovery and existing saved plans.
const categoryDefinitions = [
  ['cooking', 'Food & Cooking'],
  ['home', 'Home & Garden'],
  ['travel', 'Travel'],
  ['money', 'Finances'],
  ['health', 'Health & Fitness'],
  ['learning', 'Learning'],
  ['planning', 'Planning & Projects'],
];
const applicationPlacement = {
  'reading-room': ['learning',['planning'],'reading books audiobooks listen schedule reading list library chapter ebook commute'],
  meditation: ['health', ['learning'], 'meditate meditation mindfulness breathing focus calm stress relaxation timer self compassion guided practice wellbeing'],
  nightfall: ['health', [], 'sleep stories sleep sounds relax unwind rest ambience timer nighttime bedtime'],
  diary: ['planning', [], 'journal diary memories reflection gratitude daily writing mood'],
  verdant: ['home', [], 'flowers watering gardening houseplants'],
  'savings-finder': ['money', [], 'saving money discounts bills budgeting bargains'],
  'diy-workshop': ['home', ['learning'], 'practical skills repair woodworking decorating'],
  'learning-trainer': ['learning', [], 'revision studying memorising memorize memorise education exam'],
  'shopping-list': ['cooking', [], 'food groceries ingredients grocery'],
  'survey-studio': ['planning', [], 'questionnaire poll research'],
  'travel-planner': ['travel', [], 'holiday flights vacation trips'],
  'pack-go': ['travel', [], 'suitcase packing luggage'],
  'household-budget': ['money', [], 'bills budgeting saving money expenses'],
  'moving-planner': ['home', ['planning'], 'moving house relocation project'],
  'meal-week': ['cooking', [], 'dinner lunch breakfast recipes cooking meals'],
  gym: ['health', [], 'exercise workout fitness gym cardio'],
};
// All Planning Tools use their own original stationery illustrations.
export const applicationRegistry = [
  ...Object.entries(plannerCatalogueTools).map(([id, tool]) => {
    const [primaryCategory, secondaryCategories, keywords] = applicationPlacement[id] || ['planning', [], ''];
    return {...tool, id, title: id === 'survey-studio' ? 'Survey Studio' : tool.title,
      primaryCategory, secondaryCategories, keywords,
      picture: tool.picture || (Object.hasOwn(applicationPlacement,id) ? './assets/planner-art/' + id + '.webp' : null),
      route: tool.href ? {href: tool.href} : tool.mode ? {mode: tool.mode} : {template: id},
      available: true};
  }),
  {id:'shared-notes', title:'Shared Notes', summary:'Make lists, share photos and plan together.',
    primaryCategory:'planning', secondaryCategories:[], keywords:'notes checklist wish list collaborate share family friends',
    picture:'./assets/planner-art/shared-notes.webp?art=20261230', route:{shared:true}, available:true},
  {id:'custom', title:'Build Your Own', summary:'Create a page with notes, lists, sketches and more.',
    primaryCategory:'planning', secondaryCategories:[], keywords:'custom forms smart templates planner create build',
    picture:'./assets/planner-art/build-your-own.webp?art=20261230', route:{mode:'custom'}, available:true},
];
export const availableApplications = applicationRegistry.filter(tool => tool.available);
export const plannerCategories = categoryDefinitions.map(([id,title])=>({
  id,title,templates:availableApplications.filter(tool=>tool.primaryCategory===id||tool.secondaryCategories.includes(id)).map(tool=>tool.id),
})).filter(category=>category.templates.length);
export function libraryCategory(id) {
  return ({skills:'home',surveys:'planning',growth:'planning',relationship:'planning',family:'planning',work:'planning'})[id] ||
    (plannerCategories.some(c=>c.id===id)?id:null);
}
export function libraryPreferences(value) {
  const ids=new Set(availableApplications.map(tool=>tool.id));
  const clean=list=>Array.isArray(list)?[...new Set(list.filter(id=>ids.has(id)))]:[];
  return {favourites:clean(value?.favourites), recent:clean(value?.recent),
    sort:value?.sort==='recent'?'recent':'alphabetical', savedOpen:value?.savedOpen===true, controlsOpen:value?.controlsOpen!==false};
}
export function libraryApplications(query='', category=null, preferences={}) {
  const prefs=libraryPreferences(preferences);
  const words=query.toLocaleLowerCase('en-GB').trim().split(/\s+/).filter(Boolean);
  const match=availableApplications.filter(tool=>{
    const categories=[tool.primaryCategory,...tool.secondaryCategories];
    if(category&&!categories.includes(category))return false;
    const names=plannerCategories.filter(c=>categories.includes(c.id)).map(c=>c.title);
    const searchable=[tool.title,tool.summary,tool.search,tool.keywords,...names].join(' ').toLocaleLowerCase('en-GB');
    return words.every(word=>searchable.includes(word));
  });
  const recency=id=>{const index=prefs.recent.indexOf(id);return index<0?Infinity:index;};
  return match.sort((a,b)=>(prefs.sort==='recent'?(recency(a.id)-recency(b.id)||0):0)||a.title.localeCompare(b.title,'en-GB'));
}
// Legacy generic forms are not separate apps. They retain stable IDs and
// existing editable flow implementations, and are available under saved plans.
const formCategories = {
  holiday:'travel', celebration:'planning', project:'planning', move:'home',
  'home-improvement':'home','learning-plan':'learning',presentation:'learning',
  conference:'learning',weekend:'travel','family-event':'planning',purchase:'money',
  garden:'home','fitness-project':'health',creative:'planning',volunteer:'planning',
  'job-change':'planning','busy-period':'planning',season:'planning',
  'normal-day':'planning',morning:'planning',evening:'planning','weekly-reset':'planning',
  'time-audit':'planning',energy:'health','task-triage':'planning',desk:'home',
  digital:'planning',email:'planning',paperwork:'planning',household:'home',
  'meal-routine':'cooking','money-admin':'money','learning-log':'learning',
  habit:'health',procrastination:'planning',decision:'planning',boundaries:'planning','monthly-review':'planning',
};
export const legacyPlanningForms = plannerTemplates.filter(t=>!availableApplications.some(tool=>tool.id===t.id))
  .map(t=>({...t,category:formCategories[t.id]||'planning'}));
export const plannerFlows = {
  gym: { columns: ['Exercise', 'Load / time', 'Reps / settings', 'Notes'] },
  'pack-go': { columns: ['Item', 'Quantity', 'Traveller', 'Bag'] },
  holiday: {
    contextTitle: 'Where, who and budget',
    contextGuide: 'Destination, travellers and total spending limit.',
    tableTitle: 'Your itinerary',
    columns: ['Date', 'Place / activity', 'Travel / time', 'Booking reference'],
    noteTitle: 'Packing & departure checklist',
    noteGuide: 'Documents, clothes, medicines and things to arrange at home.',
  },
  celebration: {
    contextTitle: 'Occasion and budget',
    contextGuide: 'Who is it for, how many guests and what kind of celebration?',
    tableTitle: 'Prepare the celebration',
    columns: ['What to arrange', 'Who will do it', 'By when', 'Cost / status'],
    noteTitle: 'Guest list',
    noteGuide: 'Names, replies and dietary or access needs.',
  },
  project: {
    contextTitle: 'What does finished look like?',
    contextGuide: 'Describe the result and the limits on time or money.',
    tableTitle: 'Steps to completion',
    columns: ['Step', 'Depends on', 'Due date', 'Progress'],
    noteTitle: 'Risks & decisions',
    noteGuide: 'Only unresolved choices or things that could block progress.',
  },
  move: {
    contextTitle: 'Move details',
    contextGuide: 'Old and new address, moving date and access arrangements.',
    tableTitle: 'Moving checklist',
    columns: ['What to do / pack', 'Room / provider', 'By when', 'Contact / status'],
    noteTitle: 'First-night essentials',
    noteGuide: 'What needs to stay within reach, rather than in the moving boxes?',
  },
  'home-improvement': {
    contextTitle: 'What needs changing?',
    contextGuide: 'Describe the result, measurements and spending limit.',
    tableTitle: 'Work in order',
    columns: ['Job / material', 'Quote / cost', 'Before / by when', 'Completion check'],
    noteTitle: 'Access & guarantees',
    noteGuide: 'Permissions, disruption and guarantees to keep.',
  },
  'meal-week': {
    contextTitle: 'People and food to use',
    contextGuide: 'Dietary needs, busy evenings and food already in the fridge.',
    tableTitle: 'Meals for the week',
    columns: ['Day', 'Meal', 'Ingredients to buy', 'Prep / leftovers'],
    noteTitle: 'Quick backup',
    noteGuide: 'One easy meal for when the plan changes.',
  },
  'learning-plan': {
    contextTitle: 'What will you be able to do?',
    contextGuide: 'Name the skill and your starting point.',
    tableTitle: 'Study and practise',
    columns: ['Topic', 'Resource', 'Practice / test', 'Session / date'],
    noteTitle: 'How to check progress',
    noteGuide: 'How will you demonstrate the skill at the end?',
  },
  presentation: {
    contextTitle: 'Audience and takeaway',
    contextGuide: 'Who is attending, time available and one main message.',
    tableTitle: 'Build the session',
    columns: ['Segment', 'Minutes', 'Example / interaction', 'Material'],
    noteTitle: 'Delivery checklist',
    noteGuide: 'Venue or link, equipment, rehearsal and technical backup.',
  },
  conference: {
    contextTitle: 'Why attend?',
    contextGuide: 'Choose the learning goal and spending limit.',
    tableTitle: 'Sessions and follow-up',
    columns: ['Session / person', 'Time / place', 'Question to ask', 'Follow-up'],
    noteTitle: 'Travel & registration',
    noteGuide: 'Tickets, accommodation, booking references and claim details.',
  },
  weekend: {
    contextTitle: 'Who is going and what sounds good?',
    contextGuide: 'Preferences, budget and travel limits.',
    tableTitle: 'The day in order',
    columns: ['Time', 'Activity / place', 'Ticket / cost', 'Travel'],
    noteTitle: 'Bring & backup',
    noteGuide: 'What to take and an alternative for bad weather.',
  },
  'family-event': {
    contextTitle: 'Visit details',
    contextGuide: 'Purpose, dates and shared expectations.',
    tableTitle: 'People and arrangements',
    columns: ['Person / household', 'Arrival / departure', 'Sleeping', 'Contribution / needs'],
    noteTitle: 'Shared activities',
    noteGuide: 'A few activities and enough free time.',
  },
  purchase: {
    contextTitle: 'What must it do?',
    contextGuide: 'Must-haves and maximum total cost, including running costs.',
    tableTitle: 'Compare your options',
    columns: ['Option', 'Total cost', 'Meets must-haves?', 'Trade-off / source'],
    noteTitle: 'Your decision',
    noteGuide: 'Chosen option and why, or what still needs checking.',
  },
  garden: {
    contextTitle: 'Space and conditions',
    contextGuide: 'Sun, wind, measurements and budget.',
    tableTitle: 'Planting and care',
    columns: ['Plant / job', 'Position', 'Buy / plant when', 'Care'],
    noteTitle: 'Seasonal reminders',
    noteGuide: 'What changes with weather or the season?',
  },
  'fitness-project': {
    contextTitle: 'Starting point and aim',
    contextGuide: 'What feels manageable and what would you like to improve?',
    tableTitle: 'Your movement week',
    columns: ['Day / time', 'Activity', 'Duration / effort', 'How it felt'],
    noteTitle: 'Adjustments',
    noteGuide: 'Recovery needs and how to adapt on difficult days.',
  },
  creative: {
    contextTitle: 'What are you making?',
    contextGuide: 'Describe the finished piece and constraints.',
    tableTitle: 'Make it in stages',
    columns: ['Stage', 'Materials', 'Session / deadline', 'Progress'],
    noteTitle: 'Ideas to keep',
    noteGuide: 'References and ideas that are not part of the current steps.',
  },
  'household-budget': {
    contextTitle: 'Income and period',
    contextGuide: 'Take-home income and the month or period covered.',
    tableTitle: 'Allocate your money',
    columns: ['Category', 'Planned amount', 'Actual amount', 'Difference / action'],
    noteTitle: 'Decisions',
    noteGuide: 'Where can spending change and what buffer is needed?',
  },
  volunteer: {
    contextTitle: 'Purpose and people',
    contextGuide: 'What should the event achieve and who is it for?',
    tableTitle: 'Organise delivery',
    columns: ['Job', 'Volunteer / contact', 'Deadline', 'Resources / status'],
    noteTitle: 'On-the-day essentials',
    noteGuide: 'Access, safeguarding arrangements and contingency contacts.',
  },
  'job-change': {
    contextTitle: 'What role fits?',
    contextGuide: 'Your priorities, skills and constraints.',
    tableTitle: 'Opportunities and applications',
    columns: ['Role / organisation', 'Next action', 'Deadline', 'Status / contact'],
    noteTitle: 'Evidence to prepare',
    noteGuide: 'Examples of your work and questions for interviews.',
  },
  'busy-period': {
    contextTitle: 'What must happen?',
    contextGuide: 'Fixed commitments and what can be postponed.',
    tableTitle: 'Protect the essentials',
    columns: ['Day / deadline', 'Essential task', 'Time / help needed', 'Status'],
    noteTitle: 'Recovery & fallback',
    noteGuide: 'Where will you rest and what will you drop if time runs short?',
  },
  season: {
    contextTitle: 'Choose your priorities',
    contextGuide: 'Up to three outcomes that matter for this season.',
    tableTitle: 'A realistic route',
    columns: ['Priority / milestone', 'When', 'Time / resources', 'Progress'],
    noteTitle: 'Review questions',
    noteGuide: 'What would make you change course?',
  },
  'normal-day': {
    contextTitle: 'Which day are you reviewing?',
    contextGuide: 'Choose a typical workday or day off.',
    tableTitle: 'Walk through your day',
    columns: ['Time', 'What I do now', 'What gets in the way', 'Simpler way to do it'],
    noteTitle: 'First change to try',
    noteGuide: 'Choose one change from the table and decide when to try it.',
  },
  morning: {
    contextTitle: 'When must you be ready?',
    contextGuide: 'Wake-up time, leaving time and any fixed responsibilities.',
    tableTitle: 'Your morning in order',
    columns: ['Time / order', 'What to do', 'Prepare the night before', 'Time needed'],
    noteTitle: 'Minimum morning',
    noteGuide: 'What are the essentials when you wake up late?',
  },
  evening: {
    contextTitle: 'What time do you want to finish?',
    contextGuide: 'Choose a realistic bedtime and what tomorrow requires.',
    tableTitle: 'Wind down in order',
    columns: ['Time / order', 'What to do', 'Where / what needed', 'Time needed'],
    noteTitle: 'Minimum evening',
    noteGuide: 'The few essentials for a tired evening.',
  },
  'weekly-reset': {
    contextTitle: 'What is already fixed next week?',
    contextGuide: 'Appointments and deadlines you cannot move.',
    tableTitle: 'Reset checklist',
    columns: ['Area to check', 'What needs doing', 'When', 'Done / waiting'],
    noteTitle: 'One priority for the week',
    noteGuide: 'What deserves space once the essentials are covered?',
  },
  'time-audit': {
    contextTitle: 'Which period are you tracking?',
    contextGuide: 'Choose a representative day or week.',
    tableTitle: 'Where your time goes',
    columns: ['Time block', 'Activity', 'Time spent', 'Keep / reduce / combine'],
    noteTitle: 'What to change',
    noteGuide: 'Choose the largest useful saving rather than optimising every minute.',
  },
  energy: {
    contextTitle: 'What affects your energy?',
    contextGuide: 'Sleep, responsibilities and times you usually feel best.',
    tableTitle: 'Match work to energy',
    columns: ['Time of day', 'Energy level', 'Task / demand', 'Better timing / support'],
    noteTitle: 'Capacity limit',
    noteGuide: 'What can wait or be delegated when energy is low?',
  },
  'task-triage': {
    contextTitle: 'What limits your time today?',
    contextGuide: 'Available time and fixed deadlines.',
    tableTitle: 'Sort the tasks once',
    columns: ['Task', 'Deadline / consequence', 'Do / delegate / defer / drop', 'When / who'],
    noteTitle: 'Your first task',
    noteGuide: 'Choose the most useful task to begin.',
  },
  desk: {
    contextTitle: 'What should this space support?',
    contextGuide: 'The work you do here and what must stay within reach.',
    tableTitle: 'Reset the workspace',
    columns: ['Item / area', 'Keep / move / remove', 'Home for it', 'Action'],
    noteTitle: 'Keep it usable',
    noteGuide: 'A short reset you can repeat at the end of the day.',
  },
  digital: {
    contextTitle: 'What is hard to find or distracting?',
    contextGuide: 'Choose the device or digital area to tackle.',
    tableTitle: 'Clear one area at a time',
    columns: ['Folder / app', 'Problem', 'Keep / delete / organise', 'New location / rule'],
    noteTitle: 'Keep it tidy',
    noteGuide: 'A naming or notification rule that prevents the clutter returning.',
  },
  email: {
    contextTitle: 'When will you check messages?',
    contextGuide: 'Choose check-in times and what counts as urgent.',
    tableTitle: 'Process your messages',
    columns: ['Message / sender', 'Reply / task / file / delete', 'Due date', 'Status'],
    noteTitle: 'Rules for incoming messages',
    noteGuide: 'Useful filters, folders and expectations for response times.',
  },
  paperwork: {
    contextTitle: 'What records do you need?',
    contextGuide: 'Choose the household or work area.',
    tableTitle: 'File and follow up',
    columns: ['Document / category', 'Where stored', 'Expiry / deadline', 'Action needed'],
    noteTitle: 'Filing rule',
    noteGuide: 'How will new paperwork reach the right place?',
  },
  household: {
    contextTitle: 'Who shares the work?',
    contextGuide: 'People, availability and any limits.',
    tableTitle: 'Agree responsibilities',
    columns: ['Job', 'Person responsible', 'Frequency / day', 'What finished means'],
    noteTitle: 'Review the balance',
    noteGuide: 'Anything still unassigned or unfairly shared?',
  },
  'meal-routine': {
    contextTitle: 'What makes food difficult?',
    contextGuide: 'Dietary needs, busy days and shopping access.',
    tableTitle: 'Your repeatable food routine',
    columns: ['When', 'Meal / shop / prep', 'What is needed', 'Who / effort'],
    noteTitle: 'Staples & backup meals',
    noteGuide: 'Keep a short reusable list for busy days.',
  },
  'money-admin': {
    contextTitle: 'What period are you checking?',
    contextGuide: 'Choose a month and accounts to review.',
    tableTitle: 'Bills and subscriptions',
    columns: ['Provider', 'Amount / frequency', 'Renewal / due date', 'Keep / cancel / query'],
    noteTitle: 'Outstanding queries',
    noteGuide: 'References or details needed before deciding.',
  },
  'learning-log': {
    contextTitle: 'What are you learning?',
    contextGuide: 'Subject or skill you want to build.',
    tableTitle: 'Keep a useful learning record',
    columns: ['Date / source', 'Key insight', 'Where I will use it', 'Revisit / next practice'],
    noteTitle: 'Connections',
    noteGuide: 'How do the ideas fit together?',
  },
  habit: {
    contextTitle: 'Choose one small habit',
    contextGuide: 'Describe the action and why it matters.',
    tableTitle: 'Make it easy to repeat',
    columns: ['Trigger / when', 'Small action', 'Make it easier', 'Fallback'],
    noteTitle: 'How you will notice progress',
    noteGuide: 'Choose a simple check-in or use the Habits tab.',
  },
  procrastination: {
    contextTitle: 'What are you avoiding?',
    contextGuide: 'Name the task and what makes starting uncomfortable.',
    tableTitle: 'Remove the obstacles',
    columns: ['Obstacle', 'What would help', 'Smallest action', 'When / support'],
    noteTitle: 'Good enough',
    noteGuide: 'Define a finish you can realistically reach.',
  },
  decision: {
    contextTitle: 'What decision do you need to make?',
    contextGuide: 'Deadline and the criteria that matter most.',
    tableTitle: 'Compare on the same basis',
    columns: ['Option', 'Benefits', 'Costs / risks', 'Unknowns to check'],
    noteTitle: 'Choose and explain',
    noteGuide: 'Your choice and the reason, after checking the important unknowns.',
  },
  boundaries: {
    contextTitle: 'What is your available capacity?',
    contextGuide: 'Time and energy after essential commitments.',
    tableTitle: 'Review your commitments',
    columns: [
      'Commitment',
      'Cost in time / energy',
      'Keep / reduce / stop',
      'Conversation / action',
    ],
    noteTitle: 'Your boundary',
    noteGuide: 'A clear sentence you can use when accepting or declining.',
  },
  'monthly-review': {
    contextTitle: 'Which month are you reviewing?',
    contextGuide: 'Look back at the calendar rather than relying only on memory.',
    tableTitle: 'Learn from the month',
    columns: ['Area', 'What worked', 'What got in the way', 'Adjustment'],
    noteTitle: 'Next month\u2019s focus',
    noteGuide: 'Choose one adjustment to carry forward.',
  },
};
