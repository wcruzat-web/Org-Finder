## Accomplished [11-19]

1. logout function
2. Changed the homescreen greetings to random greetings and user's name

## Accomplished [11-25]

1. Switch Account Button
2. Announcement Components
3. Organization List Filter Buttons
4. Search Bar and Filter Button

## Accomplished [11-25] - Cruzat

1. switch account display
2. assigning of officer by admin
3. fetched name and course in profile page

## Accomplished [11-26/11-27] - Toong

1. Recommendation stacked cards + skeleton loading
2. Fixed bottomNav still present when using input fields
3. Application forms for Member Application
4. Added routes for landing page for Org Officer View

## Accomplished [11-27] - Cruzat

1. Added semester management capabilities for administrators.
2. Updated member counts to dynamically reflect the active semester.
3. Displayed the user's joined organizations on the MyOrg screen.
4. Added a "Joined" status badge to the Org Details page for active members.
5. Restricted organization announcements so they are visible only to members.
6. Fix application submission flow
7. Resolved an issue preventing administrators from creating organizations open to "All" eligible groups.
<!-- 8.  TO DO: Display submitted applications in application tab -->

## Accomplished [11-27/11-28] - Jade

1. Added Announcement Sheets for posting announcements
2. Custom modal for alerts
3. Added members pages + member cards

## Accomplished [11/28] - Cruzat

1. Hooked up the database to pull in each org's name, description, and member list.
2. Set up the Members and Applicants tabs to display their respective lists.
3. Got per-organization announcements up and running.
4. Added notifications for both students and orgs.
5. Org Officers can now accept new applicants.
6. Removal of announcement by admin
7. Removed the vacancies, both in database and admin interface
8. Implementation of inactive account rule for organization, added to admin dashboard
<!-- I NEED: applicants card for specific tab -->

## Accomplished [11/30] - Jaed

1. Minor Fix to Sheet styling
2. Application Cards
3. Buttons for Settings
4. Edit Profile and Background

## Accomplished [11/30] - Cruzat

1. Fix the member list
2. Added Cancel Application functionality
3. Display application status
4. Added changePassword backend logic
   how to use
   1. import
      ```
      import { changePassword } from "../../library/services/authService"
      ```
   2. call
      ```
      await changePassword(currentPassword, newPassword);
      ```
5. Organization member LOA hahaha
