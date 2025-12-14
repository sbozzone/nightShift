# **App Name**: Redshift Sleep Tracker

## Core Features:

- Pre-Sleep Logging: Capture 'in_bed' time and alcohol consumption status with simple toggles and buttons.
- In-Night Event Logging: One-tap logging for urination and insomnia events with timestamp capture.
- Post-Sleep Logging: Record 'out_of_bed' time, alarm usage, and sleep quality rating.
- Sleep Timeline: Summarize the night's sleep events into a readable timeline for user review and data export.
- Data Export: Allow exporting sleep logs for review with a doctor.
- Firestore Integration: Use Firestore as a real-time database to store sleep logs and events, supporting features such as alcohol consumed status, medication status and multiple time stamps related to sleeping habits
- Anonymous Authentication: Implements anonymous authentication to provide secure user data without explicit account creation. It will allow users to save sleep habit data on the firestore databases for multiple sessions

## Style Guidelines:

- Background color: Pure Black (#000000) for minimal light emission.
- Text and Icons: Deep Red (#FF0000) or Amber (#FFBF00) for night mode visibility.
- Font: 'Inter' sans-serif. Note: currently only Google Fonts are supported.
- Large, simple, high-contrast icons for easy tap recognition in low light.
- Full-screen night mode layout to minimize distractions. Prioritize large buttons.
- Minimal, non-intrusive transitions for smooth navigation without waking the user.