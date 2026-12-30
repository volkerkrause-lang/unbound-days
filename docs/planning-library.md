# Planning Tools library inventory

Development release 0.4.387. Existing tool entry points and storage schemas remain unchanged. The library has 18 distinct illustrations. Development 0.4.491 adds original matching watercolour-style artwork for Build Your Own, Meditation, Reading Room, Shared Notes and Survey Studio (480 × 480 WebP, each under 80 KB). Other existing artwork remains byte-identical. Categories are filters, not storage folders. Personalisation is scoped to the current local notebook account and device; it does not create additional Supabase traffic. Existing notebook tab pins and saved data retain their current sync behaviour.

## Applications

| Application | Stable ID | Primary category | Secondary | Existing artwork | Route |
|---|---|---|---|---|---|
| Budget Planner | `household-budget` | Finances | — | `./assets/planner-art/household-budget.webp` | template: household-budget |
| Build Your Own | `custom` | Planning & Projects | — | `./assets/planner-art/build-your-own.webp?art=20261230` | mode: custom |
| DIY Workshop | `diy-workshop` | Home & Garden | Learning | `./assets/planner-art/diy-workshop.webp` | mode: diy |
| Flashcard Studio | `learning-trainer` | Learning | — | `./assets/planner-art/learning-trainer.webp` | mode: learning |
| Gym Workout Planner | `gym` | Health & Fitness | — | `./assets/planner-art/gym.webp` | template: gym |
| Meal & Recipe Planner | `meal-week` | Food & Cooking | — | `./assets/planner-art/meal-week.webp` | mode: meals |
| Moving Planner | `moving-planner` | Home & Garden | Planning & Projects | `./assets/planner-art/moving-planner.webp` | template: moving-planner |
| Packing List | `pack-go` | Travel | — | `./assets/planner-art/pack-go.webp` | template: pack-go |
| Plant by Plant | `verdant` | Home & Garden | — | `./assets/planner-art/verdant.webp` | mode: verdant |
| Savings Finder | `savings-finder` | Finances | — | `./assets/planner-art/savings-finder.webp` | mode: savings |
| Shared Notes | `shared-notes` | Planning & Projects | — | `./assets/planner-art/shared-notes.webp?art=20261230` | shared: true |
| Shopping List | `shopping-list` | Food & Cooking | — | `./assets/planner-art/shopping-list.webp` | mode: shopping |
| Survey Studio | `survey-studio` | Planning & Projects | — | `./assets/planner-art/survey-studio.webp?art=20261230` | href: ./surveys.html |
| Travel Planner | `travel-planner` | Travel | — | `./assets/planner-art/travel-planner.webp` | mode: travel |

## Editable legacy planning forms

The 43 existing form definitions are unchanged. Five correspond to dedicated application entries above (Gym, Packing, Moving, Meal, Budget). The other 38 are generic forms, separately discoverable under Ready-made planning forms, never duplicated as applications. Existing saved, archived, custom and reusable forms remain accessible in My Saved Forms & Plans.

### Food & Cooking

- Organise food storage and shopping habits (`meal-routine`)

### Home & Garden

- Plan a house move: packing, services and moving day (`move`)
- Plan a home repair or renovation (`home-improvement`)
- Plan a garden or balcony project (`garden`)
- Organise your desk and workspace (`desk`)
- Divide household chores and responsibilities (`household`)

### Travel

- Plan a holiday: itinerary, travel and bookings (`holiday`)
- Plan a day out or weekend activities (`weekend`)

### Finances

- Compare options before a major purchase (`purchase`)
- Review bills, subscriptions and renewals (`money-admin`)

### Health & Fitness

- Set fitness goals and a weekly training schedule (`fitness-project`)
- Balance your workload with your energy (`energy`)
- Build a habit and track what helps it stick (`habit`)

### Learning

- Plan what to learn and when to study (`learning-plan`)
- Prepare a talk or teaching session (`presentation`)
- Plan conference or course attendance (`conference`)
- Record learning, reading and what to practise (`learning-log`)

### Planning & Projects

- Plan a celebration: guests, food and arrangements (`celebration`)
- Plan a personal project: milestones and next steps (`project`)
- Plan a family visit or reunion (`family-event`)
- Plan a creative project (`creative`)
- Organise a community or volunteer event (`volunteer`)
- Plan a job change or career move (`job-change`)
- Plan your workload during a busy period (`busy-period`)
- Plan goals for the coming year (`season`)
- Review your whole day and improve your routine (`normal-day`)
- Review your morning routine (`morning`)
- Review your evening routine (`evening`)
- Plan the week ahead and clear unfinished tasks (`weekly-reset`)
- Track where your time goes (`time-audit`)
- Sort tasks and choose what to do first (`task-triage`)
- Declutter digital files, apps and notifications (`digital`)
- Organise how you handle emails and messages (`email`)
- Organise paperwork and important records (`paperwork`)
- Break down a task you keep putting off (`procrastination`)
- Compare options and make a decision (`decision`)
- Review commitments and set boundaries (`boundaries`)
- Review the month and improve your organisation (`monthly-review`)

## Data and verification

No migrations, new paid dependencies, changes to personal data, image assets, Google integration, recovery schemas or production deployment. Existing app route handlers remain authoritative. The lazy image elements use the existing WebP assets and service-worker runtime caching; they are not added to core precache. Existing generic forms still use the notebook entry keys. Shared Notes and Survey Studio retain their existing Cloud/Supabase dependencies, while the private notebook modules retain local-first persistence and existing sync.
