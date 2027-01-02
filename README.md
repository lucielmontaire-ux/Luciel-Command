# Luciel-Command

A developing AI-powered real estate intelligence workstation.

## Current foundation

- React 19
- TypeScript
- Vite
- XYFlow
- Lucide

## Direction

Build a lightweight, expandable real estate workstation for:

- Property intake and information extraction
- Web-based property research
- Comparable sales research
- Investment calculations and underwriting
- Visual AI workflows and workstation rendering

The application is being developed incrementally. Demonstration visuals
must remain distinguishable from actual research and automated activity.

## Development

Install dependencies:

\\\ash
npm install
\\\

Start development:

\\\ash
npm run dev
\\\

Build:

\\\ash
npm run build
\\\

## License

MIT


## Local Notion CRM connection

The app includes a read-only bridge for the existing Deal Desk CRM. It reads the Properties, Buyers, Deal Sources and Referrals data sources; it does not create, update, archive or delete CRM records.

1. Create an internal Notion integration and grant it read-content access only.
2. Share the Deal Desk CRM page and its four databases with that integration.
3. Copy .env.example to .env.local and set NOTION_API_KEY in .env.local.
4. In a separate terminal, run npm run server.
5. Restart the Vite development server with npm run dev, then open System Observatory and choose Test connection & load CRM.

The token is read only by the local Node process. It is never placed in browser code, returned by an API route, or stored in the repository. Keep .env.local private. This bridge is local-only and exposes GET routes only.
