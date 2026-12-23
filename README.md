# Pexx Home Dashboard

An Android wall dashboard for a small homelab. A phone on permanent power shows live readings from a Linux server, a laptop and a desktop on one screen.

![Dashboard with sample data](docs/dashboard.jpg)

## What it does

- Shows live processor, memory, storage and temperature readings for each machine.
- Shows network health, service health and Pi-hole ad blocking.
- Refreshes every five seconds and marks old readings as stale.
- Opens with a login, and only reads: it has no controls for any machine.

A small Python collector on the server gathers the readings and serves them to the app over the home network, protected by a token.

## Built with

React, TypeScript, Vite, Tailwind, Capacitor and Python.

This is a public copy of a private project. Network addresses and machine names are placeholders, and the picture uses sample data.
