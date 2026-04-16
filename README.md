# PrimeTrade Assessment - Auth + Tasks

## Project overview
This is a simple fullstack app for the assessment. It has user auth with JWT, role based access, and CRUD for tasks. I kept it clean but not over complicated.

## Tech stack (why I picked these)
- Next.js (easy to ship backend + frontend together)
- MongoDB + Mongoose (quick schema and easy to work with)
- JWT + bcrypt (auth and password hashing)
- Zod (input validation without too much code)
- Tailwind CSS (fast UI styling, not default looking)

## How to run
1) Install deps

```
npm install
```

2) Add `.env.local` in project root

```
MONGODB_URI=your_mongo_uri
JWT_SECRET=any_long_secret
ADMIN_CODE=optional_admin_code
```

3) Start dev server

```
npm run dev
```

Open http://localhost:3000

## Step by step (for reviewer)
1) `npm install`
2) Create `.env.local` in root and add your Mongo + JWT secret
3) `npm run dev`
4) Open http://localhost:3000
5) Register a user (optional admin with `ADMIN_CODE`)
6) Login and create a few tasks
7) Use the filters (All / Open / Done) to check the list
8) If you want API testing, import the Postman collection and set `baseUrl` and `token`

## Features implemented
- Register + login with hashed passwords and JWT
- Role based access (admin sees all tasks, users only their own)
- CRUD for tasks
- API versioning with `/api/v1`
- Input validation and error responses
- Postman collection in `docs/PrimeTrade-API.postman_collection.json`
- If you set `ADMIN_CODE`, you can register with that code to create an admin user

## API documentation
I added a Postman collection file. Set `baseUrl` and `token` variables there, then you can hit all endpoints fast.

## USP (small extra)
I added quick filters (All / Open / Done) in the dashboard so you can slice tasks without any extra API call.

## Challenges I faced
- Getting the JWT flow clean from frontend to backend
- Making sure role checks are done on task routes
- Keeping UI simple but not boring

## Future improvements
- Move JWT to httpOnly cookies
- Add pagination when tasks are large
- Add rate limiting for auth endpoints

## Scalability note
The code is split by `api/v1`, `models`, and `lib` so new modules can follow the same pattern. Later this can go into separate services or add caching and load balancing if traffic grows.
