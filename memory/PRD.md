# Food Connect Hub CMS - PRD

## Original Problem Statement
Recreate the Food Connect Hub / Philly Food Summit 2026 site with easy buttons to add/delete/update images or text anywhere on the site. Make it easy for regular ongoing updates with configurable contact email (Ted@comeconnect.site).

## User Choices
1. Both inline editing + admin dashboard for content management
2. Simple password-protected admin access (no user accounts)
3. Both image upload and external URLs for images
4. Visual improvements to design
5. Configurable main email address for inquiries
6. Event registration form (without email confirmations)

## Architecture
- **Frontend**: React 19 with Tailwind CSS, React Router
- **Backend**: FastAPI with MongoDB (motor async driver)
- **Authentication**: Simple password-based admin auth with token
- **Content Management**: MongoDB collections for content, settings, and registrations

## Core Requirements
- [x] Hero section with event details (editable)
- [x] About Us section with CCC info
- [x] Mission & Vision section
- [x] Resources section (4 items with Google Docs/Forms links)
- [x] Team section (6 members with photos)
- [x] Event/Summit section with schedule
- [x] Contact section
- [x] Inline editing when admin is logged in
- [x] Admin dashboard for global settings
- [x] Event registration form with attendee collection
- [x] Registration management in admin dashboard

## User Personas
1. **Site Admin (Ted)**: Manages content, updates event info, adds/removes team members, views registrations
2. **Community Members**: View event info, access resources, contact CCC, register for event
3. **Grassroots Organizations**: Find resources, register for events

## What's Been Implemented

### Jan 10, 2026 - Initial MVP
- ✅ Complete landing page with all sections matching original site
- ✅ Admin login with password protection (default: admin123)
- ✅ Inline editing mode for all text and images
- ✅ Admin dashboard at /admin for settings
- ✅ Configurable contact email (used in mailto links)
- ✅ Image upload + external URL support
- ✅ Add/delete team members and resources
- ✅ All original content preserved (6 team members, 4 resources, 4 schedule items)
- ✅ Improved UI with Fraunces + DM Sans fonts, terracotta/sage color scheme

### Jan 10, 2026 - Registration Feature
- ✅ Event registration form modal
- ✅ Collects: name, email, organization, role, dietary restrictions, sessions, comments
- ✅ Duplicate email prevention
- ✅ Admin dashboard Registrations tab
- ✅ View all registrations in table
- ✅ Export registrations to CSV
- ✅ Delete registrations

## API Endpoints
- `GET /api/content/all` - Get all site content
- `POST /api/auth/login` - Admin login
- `GET /api/settings` - Get site settings
- `PUT /api/settings` - Update settings (requires token)
- `PUT /api/content/{type}` - Update content section
- `POST /api/team/member` - Add team member
- `DELETE /api/team/member/{id}` - Delete team member
- `POST /api/resources/item` - Add resource
- `DELETE /api/resources/item/{id}` - Delete resource
- `POST /api/upload` - Upload image
- `POST /api/registrations` - Create registration (public)
- `GET /api/registrations` - Get all registrations (requires token)
- `DELETE /api/registrations/{id}` - Delete registration (requires token)

## Backlog (P0-P2)

### P0 - Critical
- None remaining

### P1 - Important
- [ ] Email confirmations for registrations (requires SendGrid)
- [ ] Image cropping/resizing before upload
- [ ] Content version history/undo

### P2 - Nice to Have
- [ ] Analytics dashboard
- [ ] Multi-language support
- [ ] Rich text editor for descriptions
- [ ] Bulk content export/import

## Next Tasks
1. Add SendGrid integration for registration confirmation emails
2. Add analytics to track page views and registration conversions
3. Set up automatic database backups
