

\# WATCHTOWER



A mobile community incident-reporting application that allows users to report incidents, share location information and photos, and stay informed about reports submitted by other users.



\## Features



\- User registration and login.

\- Submit incidents with titles, categories and descriptions.

\- Capture geographical coordinates using device GPS.

\- Upload incident photographs.

\- Browse community incident reports.

\- Filter incidents by category.

\- View personal submissions through My Reports.

\- Real-time incident feed updates.

\- In-app notifications for newly submitted incidents.



\## Technology Stack



\- HTML5

\- CSS3

\- JavaScript

\- Vite

\- Apache Cordova

\- Supabase Authentication

\- Supabase PostgreSQL Database

\- Supabase Storage

\- Supabase Realtime

\- Android



\## Project Structure



```text

watchtower/

├── www/

│   ├── css/

│   │   └── style.css

│   ├── js/

│   │   ├── app.js

│   │   └── supabase.js

│   └── index.html

├── .env.example

├── .gitignore

├── package.json

└── package-lock.json

```



\## Getting Started



\### Requirements



\- Node.js and npm

\- A Supabase project

\- Apache Cordova CLI (for mobile packaging)



\### Installation



Clone the repository:



```bash

git clone https://github.com/YOUR-GITHUB-USERNAME/watchtower.git

cd watchtower

npm install

```



\### Supabase Configuration



Create a `.env` file in the project root using `.env.example` as a template.



Configure:



```env

VITE\_SUPABASE\_URL=your-supabase-project-url

VITE\_SUPABASE\_ANON\_KEY=your-supabase-publishable-key

```



Never expose service-role keys or secret keys in a client application.



\### Run Locally



```bash

npm run dev

```



\### Production Build



```bash

npm run build

```



The production build is generated in the `dist` directory.



\## Notifications



WATCHTOWER uses Supabase Realtime to update the incident feed and display in-app notifications while the application is open and connected.



These are in-app notifications, not native push notifications when the application is closed.



\## Security



Supabase handles authentication, database access and image storage. Database and storage access should be protected with appropriate Row Level Security (RLS) and storage policies.



\## Developer



\*\*Adams Friday\*\*



Frontend Developer | Computer Science Student



GitHub: https://github.com/fk-adams



Portfolio: https://adams-portfolio.vercel.app/



