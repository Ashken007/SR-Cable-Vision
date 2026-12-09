# SR Cable Vision

A web-based subscriber and service management portal for SR Cable Vision. The application brings customer account management, subscription plans, billing, complaints, renewals, and administration into one interface.

## Live Demo

- **Vercel Demo:** [https://sr-cable-vision.vercel.app/](https://sr-cable-vision.vercel.app/)
- **Official Live Website:** [https://www.srcablevision.in/](https://www.srcablevision.in/)

## Features

### Customer portal
- Customer sign-in using a registered mobile number and password.
- View subscriber profile, connection details, set-top-box ID, and active subscription.
- View plan validity and expiry information.
- Browse the channels included in the current plan.
- View payment history and download invoice PDFs.
- Raise service complaints and track ticket status.
- Submit plan renewal or upgrade requests.

### Admin portal
- Admin dashboard and subscriber overview.
- Create, update, search, and manage customer records.
- Manage cable TV, broadband, and combo plans.
- Review and update service complaints.
- Track payments, billing records, and reports.
- Import customer records from spreadsheets.
- View notifications and audit activity.
- Configure administrator profile and application settings.

### Integrations
- Supabase for subscriber data and cross-session/device synchronization.
- Supabase Realtime for database-change and broadcast updates.
- CCAvenue server-side payment initiation, response handling, webhook, and order-status endpoints.
- PDF invoice generation and spreadsheet import/export support.

> **Integration note:** CCAvenue payments require valid merchant credentials and the correct gateway configuration. The repository also contains a simulated OTP API that returns a development OTP; it is not a production SMS/email delivery service and must be secured or replaced before production use.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Database and Realtime | Supabase |
| Payment Gateway | CCAvenue |
| Charts | Recharts |
| PDF generation | jsPDF |
| Spreadsheet support | xlsx |
| Icons and animation | Lucide React, Motion |
| AI SDK dependency | Google GenAI SDK |

## Project Structure

```text
SR-Cable-Vision/
├── api/                     # Serverless API handlers
├── assets/                  # Static assets
├── src/
│   ├── components/
│   │   ├── admin/            # Admin dashboard and management pages
│   │   ├── auth/             # Authentication and registration UI
│   │   ├── common/           # Shared layout components
│   │   └── customer/         # Customer portal components
│   ├── data/                 # Initial data and plan catalog
│   ├── lib/                  # Storage and Supabase client
│   ├── server/               # CCAvenue server-side integration
│   ├── services/             # Realtime sync and PDF services
│   └── types/                # TypeScript models
├── server.ts                 # Express + Vite development server
├── supabase-ccavenue-setup.sql
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vercel.json
```

## Getting Started

### Prerequisites
- Node.js (LTS recommended)
- npm or Bun
- A Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/Ashken007/SR-Cable-Vision.git
cd SR-Cable-Vision
```

### 2. Install Dependencies

Using npm:

```bash
npm install
```

Or using Bun:

```bash
bun install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the Supabase values:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```

For CCAvenue payment processing, configure the server-side credentials:

```env
CCAVENUE_MERCHANT_ID=your_merchant_id
CCAVENUE_ACCESS_CODE=your_access_code
CCAVENUE_WORKING_KEY=your_working_key
CCAVENUE_MODE=test
```

Set the application/admin details and any other keys required by the features you enable, following `.env.example`. Never commit real credentials or private keys. Keep CCAvenue credentials server-side; do not expose them through variables prefixed with `VITE_`.

If you are using the Supabase database setup provided in this repository, review and run `supabase-ccavenue-setup.sql` in the Supabase SQL Editor.

### 4. Start the Development Server

```bash
npm run dev
```

The Express + Vite development server runs at:

```text
http://localhost:3000
```

Health endpoint:

```text
http://localhost:3000/api/health
```

### 5. Build for Production

```bash
npm run build
npm start
```

The build command creates the frontend production bundle and bundles the Express server.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Express server with Vite middleware |
| `npm run build` | Build the frontend and bundle the server |
| `npm start` | Start the bundled production server |
| `npm run lint` | Run TypeScript type checking |
| `npm run clean` | Remove generated build output |

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server health check |
| POST | `/api/ccavenue/initiate-payment` | Create a CCAvenue payment request |
| POST | `/api/ccavenue/handle-response` | Process the gateway response |
| POST | `/api/ccavenue/webhook` | Handle server-to-server payment notification |
| GET | `/api/ccavenue/order-status/:orderId` | Retrieve payment order status |
| GET | `/api/ccavenue/config-status` | Check whether gateway credentials are configured |
| POST | `/api/auth/otp/send` | Development OTP generation endpoint |
| POST | `/api/auth/otp/verify` | Development OTP verification endpoint |

## Important Security Notes

- The OTP endpoints in `server.ts` are simulated: the generated OTP is logged and returned in the API response, and a test master OTP is accepted. Do not expose these endpoints in a production deployment.
- Configure Supabase Row Level Security (RLS) policies for every table containing customer or payment data.
- Never commit `.env` files, payment gateway working keys, or other secrets.
- Review authentication and authorization logic before using the portal with real subscriber information.
- Test CCAvenue callbacks and webhook verification in the gateway's test environment before enabling live payments.

## Developer

**Ashken R**  
B.Tech – Information Technology, SRM Easwari Engineering College

- GitHub: [Ashken007](https://github.com/Ashken007)
- LinkedIn: [Ashken R](https://www.linkedin.com/in/ashken-r-1aaa8b336/)

---

If you find this project useful, consider giving the repository a star.
