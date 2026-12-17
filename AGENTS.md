# GimmeChocolate

- See [README.md](README.md) for setup, Firebase configuration, and build commands. See [DESIGN.md](DESIGN.md) for product requirements and MVP proposals.
- Keep the local demo usable without Firebase configuration. When changing behavior shared by the demo and the live room, check both modes.
- Preserve Firestore access boundaries. Room members can see shared contributions. Individual consumption estimates are visible to the corresponding guest and the organizer. The private guest list and full budget are organizer-only.
- For code changes, run `npm run typecheck` and `npm test`.
- For changes to Firestore rules or access behavior, also run `npx firebase-tools emulators:exec --only firestore --project demo-gimmechocolate "npm run test:rules"`.
