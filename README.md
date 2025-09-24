# Smart Study Planner

A simple web-based study planner application designed to help students organize their assignments, track goals, and manage their academic schedule.

## Features

- **Task Management**: Add, edit, and organize your assignments with due dates
- **Calendar View**: Visual monthly calendar to see all your tasks and deadlines
- **Study Goals**: Set and track your academic goals with progress monitoring
- **Progress Stats**: View basic statistics about completed tasks and study habits
- **Subject Categories**: Organize tasks by different subjects and courses
- **User Profile**: Personal dashboard with academic information and activity tracking

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES6+)
- Font Awesome Icons
- Google Fonts (Inter)
- Local Storage for data persistence

## Getting Started

1. Clone or download the project files
2. Open `index.html` in your web browser
3. Create an account to start using the study planner
4. Begin adding tasks and setting study goals

## File Structure

```
internship/
├── index.html          # Main HTML file with all pages
├── styles.css          # Complete CSS styling
├── script.js           # JavaScript application logic
└── README.md          # Project documentation
```

## How to Use

### Getting Started
1. Visit the homepage and click "Get Started" or "Login"
2. Create a new account with your student details
3. Fill in your academic information (name, department, year, etc.)

### Managing Tasks
1. Go to the Tasks tab
2. Click "Add New Task" to create assignments
3. Set due dates, priorities, and subjects
4. Mark tasks as complete when finished

### Using the Calendar
1. Navigate to the Calendar tab
2. View tasks organized by month
3. Click on dates to see task details
4. Use navigation arrows to browse different months

### Setting Goals
1. Access the Goals tab
2. Create study goals with target dates
3. Track progress as you work toward completion
4. View goal statistics and achievements

### Viewing Progress
1. Check the Analytics tab for study statistics
2. Monitor your task completion rates
3. Track study streaks and productivity patterns

## Browser Compatibility

This application works on modern web browsers including:
- Chrome
- Firefox
- Safari
- Edge

## Data Storage

All data is stored locally in your browser using Local Storage. This means:
- Your data stays private on your device
- No internet connection required after initial load
- Data persists between browser sessions
- Clearing browser data will remove your information

## Project Purpose

This project was created as part of an internship to demonstrate web development skills including:
- Frontend development with HTML, CSS, and JavaScript
- User interface design and user experience
- Local data management
- Responsive web design
- Form handling and validation

## Future Enhancements

Potential improvements that could be added:
- Export tasks to PDF or other formats
- Email reminders for upcoming deadlines
- Study time tracking
- Collaboration features for group projects
- Mobile app version

## Support

If you encounter any issues or have questions about using the study planner, please check that:
- JavaScript is enabled in your browser
- You're using a supported browser version
- Local storage is not disabled

---

*Built for students, by students. Happy studying!*

## Enhancements (2025-09)

- Bright, animated gradient theme applied site‑wide
- Subtle entrance animations on auth forms (header fade, staggered fields)
- Validation feedback with a tiny shake and input highlight on errors
- Consistent hover and transition polish on navigation, cards, tasks, calendar
- Session persistence: stays logged in after refresh
- Profile page styling for high contrast, improved readability

## Motion and Accessibility

- Respects `prefers-reduced-motion: reduce` to disable animations
- Motion tuning classes (optional):
  - Add `motion-calm` to `<body>` for calmer animations
  - Add `motion-fast` to `<body>` for snappier UI

## Tips and Troubleshooting

- If profile details don’t appear, ensure you’re logged in and open the Profile tab. Data is loaded from Local Storage.
- To clear input error highlighting, start typing in the field; it will auto‑clear.
- If you see a “Service Worker registration failed” message in the console, it likely comes from an old SW on the same origin. This project does not include a service worker by default.
  - In Chrome DevTools: Application → Service Workers → Unregister; then Clear storage → Clear site data; hard reload.
  - Serve via `http://localhost` rather than `file://` when testing advanced browser APIs.

## Local Storage Notes

- All data (tasks, goals, profile) is stored in the browser’s Local Storage.
- Data persists across refreshes. Logging out clears only the active session, not saved data.

