---
description: Repository Information Overview
alwaysApply: true
---

# Adhkar Muslim PWA Information

## Summary
A Progressive Web App (PWA) for Muslim daily remembrances (Adhkar) including morning, evening, sleep, waking up, and post-prayer remembrances. The application works offline, features a counter for repetitions, favorites functionality, theme switching (light/dark), font size adjustment, and notification capabilities.

## Structure
- **app.js**: Main JavaScript application code with modules for utilities, storage, data loading, audio control, and UI rendering
- **index.html**: Main HTML structure with views for home, category, favorites, and settings
- **styles.css**: CSS styling for the application
- **adhkar.json**: Data file containing all remembrances organized by categories
- **manifest.json**: PWA configuration for installation on devices
- **favicon.svg**: Application icon in SVG format

## Language & Runtime
**Language**: JavaScript (ES6+)
**Runtime**: Browser-based
**Build System**: None (vanilla JavaScript)
**Package Manager**: None (no external dependencies)

## Application Architecture
The application is structured in a modular pattern with self-contained components:
- **Utilities Module**: Helper functions for DOM manipulation, formatting, and UI notifications
- **Storage Module**: Local storage management for favorites, counters, theme, font size, and notifications
- **Data Module**: Handles loading and accessing the JSON data file
- **Audio Controller**: Manages audio playback for remembrances
- **App Module**: Main application logic, UI rendering, and event handling

## Main Features
- **Categorized Remembrances**: Organized by time/occasion (morning, evening, sleep, etc.)
- **Counter System**: Tracks repetition counts for each remembrance
- **Favorites**: Save frequently used remembrances
- **Search**: Full-text search across all remembrances
- **Theme Switching**: Light/dark mode with system preference detection
- **Font Size Adjustment**: Three size options for better readability
- **Notifications**: Configurable reminders for morning and evening remembrances
- **Offline Support**: Full functionality without internet connection
- **Sharing**: Share remembrances via native sharing APIs
- **Copy to Clipboard**: Easy copying of remembrance text

## Data Structure
**Main Data File**: adhkar.json
**Organization**:
- Categories (morning, evening, sleep, etc.)
- Each category contains multiple remembrance items
- Each item has: ID, title, text, repetition count, source, virtue, tags, and audio path

## PWA Configuration
**Manifest**: manifest.json
**Display Mode**: Standalone
**Theme Color**: #0a6847
**Background Color**: #0a6847
**Icons**: 192x192 and 512x512 sizes
**Language**: Arabic (RTL)
**Start URL**: ./index.html

## Usage
The application runs directly in the browser. No build or installation steps are required. Simply open index.html in a web browser or access the deployed URL. For PWA installation, users can add to home screen from a compatible browser.