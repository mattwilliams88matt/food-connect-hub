# Food Connect Hub CMS - PRD

## Original Problem Statement
Recreate the Food Connect Hub / Philly Food Summit 2026 site with easy buttons to add/delete/update images or text anywhere on the site. Make it easy for regular ongoing updates with configurable contact email (Ted@comeconnect.site).

## User Choices
1. Both inline editing + admin dashboard for content management
2. Simple password-protected admin access (no user accounts)
3. Both image upload and external URLs for images
4. Visual improvements to design
5. Configurable main email address for inquiries

## Architecture
- **Frontend**: React 19 with Tailwind CSS, React Router
- **Backend**: FastAPI with MongoDB (motor async driver)
- **Authentication**: Simple password-based admin auth with token
- **Content Management**: MongoDB collections for content and settings

## Core Requirements
- [ ] Hero section with event details (editable)
- [ ] About Us section with CCC info
- [ ] Mission & Vision section
- [ ] Resources section (4 items with Google Docs/Forms links)
- [ ] Team section (6 members with photos)
- [ ] Event/Summit section with schedule
- [ ] Contact section
- [ ] Inline editing when admin is logged in
- [ ] Admin dashboard for global settings

## User Personas
1. **Site Admin (Ted)**: Manages content, updates event info, adds/removes team members
2. **Community Members**: View event info, access resources, contact CCC
3. **Grassroots Organizations**: Find resources, register for events

## What's Been Implemented (Jan 10, 2026)
- ✅ Complete landing page with all sections matching original site
- ✅ Admin login with password protection (default: admin123)
- ✅ Inline editing mode for all text and images
- ✅ Admin dashboard at /admin for settings
- ✅ Configurable contact email (used in mailto links)
- ✅ Image upload + external URL support
- ✅ Add/delete team members and resources
- ✅ All original content preserved (6 team members, 4 resources, 4 schedule items)
- ✅ Improved UI with Fraunces + DM Sans fonts, terracotta/sage color scheme
- ✅ Mobile responsive design
- ✅ Glass-morphism header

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

## Backlog (P0-P2)

### P0 - Critical
- None remaining

### P1 - Important
- [ ] Image cropping/resizing before upload
- [ ] Content version history/undo
- [ ] Bulk content export/import

### P2 - Nice to Have
- [ ] Event registration form (store registrations in DB)
- [ ] Email notifications for new registrations
- [ ] Analytics dashboard
- [ ] Multi-language support
- [ ] Rich text editor for descriptions

## Next Tasks
1. Consider adding email notifications via SendGrid for registrations
2. Add analytics to track page views
3. Set up automatic backups for content
