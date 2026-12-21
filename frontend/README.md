# Loopbook — Frontend

React (Vite) · Redux Toolkit + RTK Query · React Router · Tailwind (or CSS Modules) · React Hook Form + Zod

Hosted on **Netlify**. Needs `VITE_API_URL` and a `_redirects` file (`/* /index.html 200`).

## Planned structure
```
src/
  app/          store, RTK Query base api
  features/     auth, designs, requests, kit (pattern viewer + row tracker), admin
  components/   DesignCard, FilterBar, StatusTimeline, YouTubeEmbed, PatternViewer, ImageUploader…
  pages/        Home, Gallery, DesignPage, MakeKit, MyRequests, Inbox, Admin/*
  routes/       public, crocheter and admin route groups + guards
  hooks/  utils/
```

See [../docs/DESIGN.md](../docs/DESIGN.md) sections 7 and 10 for pages, Redux slices and features.
