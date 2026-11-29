# ReMarket

Autonomous Senior Full-Stack React Native/Expo Engineer implementation of a multi-platform second-hand marketplace.

## Tech Stack
- **Frontend:** Expo, React Native, React Native Web, Expo Router, TypeScript
- **UI:** React Native Paper (Material Design 3)
- **Data:** Supabase (PostgreSQL, Auth, Storage, Realtime), TanStack Query
- **Local:** SQLite (Native), IndexedDB (Web)
- **AI:** Streaming LLM via Supabase Edge Functions
- **Architecture:** Clean Architecture (Domain, Data, Presentation)

## Development
```bash
pnpm install
pnpm start
```

For iPhone Expo Go over LAN, connect the iPhone and computer to the same Wi-Fi network. Start Metro and scan its new QR code in Expo Go:

```bash
npx expo start --lan --clear
```

Do not hardcode the computer's IP in app configuration. This computer currently uses `192.168.2.120`; if Expo Go cannot connect, allow Node.js through Windows Firewall for private networks and confirm both devices are on the same Wi-Fi.

If LAN routing is unavailable, install the tunnel helper once and start through a tunnel:

```bash
npm install --global @expo/ngrok@^4.1.0
npx expo start --tunnel --clear
```

Keep the terminal running while the app loads. The iPhone needs internet access for tunnel mode; disable VPN/proxy temporarily if the tunnel cannot connect.

## Testing
```bash
pnpm test:all
pnpm arch:check
pnpm lint
pnpm typecheck
```

## Documentation
- [Implementation Status](docs/IMPLEMENTATION_STATUS.md)
- [Architecture](docs/ARCHITECTURE.md)
