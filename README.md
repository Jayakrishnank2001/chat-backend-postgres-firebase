# Chat Backend API

A real-time-chat backend assignment built with **Node.js, Express,
TypeScript, PostgreSQL, Prisma, Firebase Admin SDK, and Cloud
Firestore**.

The application supports direct one-to-one chats, group chats, message
operations, read receipts, last-seen tracking, and listing a user's
chats. Relational data is stored in PostgreSQL, while chat messages and
message-related metadata are stored in Firestore.

> **Repository:** https://github.com/Jayakrishnank2001/chat-backend-postgres-firebase\
> **Deployed API:** https://chat-backend-postgres-firebase.onrender.com/api

------------------------------------------------------------------------

## Table of Contents

-   [Features](#features)
-   [Tech Stack](#tech-stack)
-   [Architecture](#architecture)
-   [Database Design](#database-design)
-   [Firestore Data Structure](#firestore-data-structure)
-   [Project Structure](#project-structure)
-   [API Reference](#api-reference)
-   [Getting Started](#getting-started)
-   [Environment Variables](#environment-variables)
-   [Database Setup and Migrations](#database-setup-and-migrations)
-   [Seeding Sample Users](#seeding-sample-users)
-   [Running the Application](#running-the-application)
-   [Postman Collection](#postman-collection)
-   [Error Handling](#error-handling)
-   [Design Decisions](#design-decisions)

------------------------------------------------------------------------

## Features

### Required APIs

-   Create or retrieve a one-to-one chat.
-   Send messages in a chat.
-   Retrieve chat messages in chronological order, with a configurable
    limit.
-   Mark a message as read.
-   Update a user's last-seen message in a chat.
-   List all chats that a user belongs to.

### Additional Features

-   Create group chats.
-   Add members to a group chat.
-   Remove members from a group chat.
-   Edit a message sent by the requesting user.
-   Soft-delete a message sent by the requesting user.

### Other Implementation Details

-   Strict TypeScript configuration.
-   Class-based controllers and services.
-   PostgreSQL relational models managed through Prisma ORM.
-   Firestore subcollections for chat messages.
-   Input validation and centralized error handling.
-   Postman collection for testing the API endpoints.

------------------------------------------------------------------------

## Tech Stack

  Technology           Purpose
  -------------------- ------------------------------------------
  Node.js              JavaScript runtime
  Express.js           HTTP server and routing
  TypeScript           Static typing
  PostgreSQL           Users, chats, and chat memberships
  Neon                 Hosted PostgreSQL database
  Prisma ORM           Database schema, migrations, and queries
  Firebase Admin SDK   Server-side Firebase integration
  Cloud Firestore      Messages and chat-related metadata
  Postman              API testing

------------------------------------------------------------------------

## Architecture

The application uses a modular, layered architecture. Routes receive
HTTP requests, controllers handle request validation and HTTP responses,
and services contain the business logic.

``` text
Client / Postman
      |
      v
Express Routes
      |
      v
Controllers
      |
      v
Services
   /      \
  v        v
Prisma   Firebase Admin SDK
  |        |
  v        v
Neon     Cloud Firestore
Postgres
```

### Responsibility by layer

-   **Routes:** Define endpoint paths and connect them to controller
    methods.
-   **Controllers:** Read route parameters and request bodies, validate
    input, call services, and return HTTP responses.
-   **Services:** Implement application rules and coordinate database
    operations.
-   **Prisma:** Handles relational database queries and relationships.
-   **Firebase Admin SDK:** Provides trusted server-side access to
    Firestore.
-   **Middleware:** Handles errors and requests to unknown routes.

### Why two databases?

The project uses each database for the type of data it handles well:

-   **PostgreSQL** stores structured relational data: users, chats, and
    chat memberships.
-   **Firestore** stores chat messages and message-related metadata such
    as read receipts and last-seen information.

This keeps relational entities and membership relationships in
PostgreSQL while storing message documents in Firestore.

------------------------------------------------------------------------

## Database Design

PostgreSQL contains three main models.

### User

Stores application users.

  Field         Description
  ------------- ----------------------
  `id`          UUID primary key
  `name`        User's name
  `email`       Unique email address
  `createdAt`   Record creation time
  `updatedAt`   Last update time

### Chat

Stores direct and group chat records.

  Field         Description
  ------------- ---------------------------------------------------
  `id`          UUID primary key
  `type`        `DIRECT` or `GROUP`
  `name`        Optional group chat name
  `directKey`   Unique key used to prevent duplicate direct chats
  `createdAt`   Record creation time
  `updatedAt`   Last update time

### ChatMember

Connects users to chats.

  Field        Description
  ------------ --------------------------
  `id`         UUID primary key
  `chatId`     Related chat ID
  `userId`     Related user ID
  `role`       `ADMIN` or `MEMBER`
  `joinedAt`   Membership creation time

A unique constraint on `(chatId, userId)` prevents the same user from
being added to a chat more than once. The `directKey` on direct chats is
based on the two user IDs in a canonical order, so creating a direct
chat with the same users in reverse order returns the existing chat
instead of creating a duplicate.

------------------------------------------------------------------------

## Firestore Data Structure

Messages are stored in a nested collection under each chat.

``` text
chats/
  {chatId}/
    lastSeen:
      {userId}: {messageId}
    messages/
      {messageId}/
        senderId: "user-uuid"
        text: "Hello!"
        createdAt: Timestamp
        readBy: ["user-uuid"]
        isEdited: false
        isDeleted: false
```

Message documents may also contain edit and deletion metadata, such as
`updatedAt` and `deletedAt`.

### Message operations

-   **Send:** Creates a message document with a server-generated
    timestamp and an initially empty `readBy` array.
-   **Read receipt:** Adds the reader's user ID to `readBy` using
    Firestore's `arrayUnion`, avoiding duplicate reader IDs.
-   **Last seen:** Stores the last-seen message ID for each user in the
    chat document's `lastSeen` map.
-   **Edit:** Updates the message text and records edit metadata. Only
    the original sender can edit the message.
-   **Delete:** Uses soft deletion. The message document remains, but
    its text is removed and deletion metadata is recorded. This
    preserves the message record while allowing the API to represent it
    as deleted.

------------------------------------------------------------------------

## Project Structure

``` text
chat-backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── postman/
│   └── chat-backend.postman_collection.json
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   ├── env.ts
│   │   └── firebase.ts
│   ├── middleware/
│   │   ├── error.middleware.ts
│   │   └── not-found.middleware.ts
│   ├── modules/
│   │   ├── chat/
│   │   │   ├── chat.routes.ts
│   │   │   ├── chat.controller.ts
│   │   │   ├── chat.service.ts
│   │   │   ├── message.controller.ts
│   │   │   ├── message.service.ts
│   │   │   ├── group.controller.ts
│   │   │   └── group.service.ts
│   │   └── user/
│   │       ├── user.routes.ts
│   │       ├── user.controller.ts
│   │       └── user.service.ts
│   ├── app.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── package.json
├── prisma.config.ts
├── tsconfig.json
└── README.md
```

------------------------------------------------------------------------

## API Reference

All endpoints are prefixed with `/api`.

Set the base URL to:

``` text
http://localhost:3000/api
```

For a deployed instance, replace this with the deployed API URL.

### 1. Create or Get Direct Chat

**POST** `/chat/create`

Creates a direct chat between two users. If a direct chat already exists
for the same pair of users, the existing chat is returned.

Request body:

``` json
{
  "userAId": "USER_A_UUID",
  "userBId": "USER_B_UUID"
}
```

Successful response data:

``` json
{
  "id": "CHAT_UUID"
}
```

### 2. Send Message

**POST** `/chat/:chatId/message/send`

Sends a message to a chat. The sender must be a member of the chat.

Request body:

``` json
{
  "senderId": "USER_UUID",
  "text": "Hello, how are you?"
}
```

### 3. Get Messages

**GET** `/chat/:chatId/messages?limit=50`

Returns messages for a chat in chronological order. The `limit` query
parameter is optional and defaults to `50`. The implementation validates
the requested limit.

Example:

``` text
GET /api/chat/CHAT_UUID/messages?limit=20
```

### 4. Mark Message as Read

**POST** `/chat/:chatId/message/:messageId/read`

Adds the user's ID to the message's `readBy` array. The user must be a
member of the chat.

Request body:

``` json
{
  "userId": "USER_UUID"
}
```

### 5. Update Last-Seen Message

**POST** `/chat/:chatId/lastseen`

Updates the last-seen message for a user in a chat. The specified
message must belong to the chat.

Request body:

``` json
{
  "userId": "USER_UUID",
  "messageId": "MESSAGE_ID"
}
```

### 6. List User Chats

**GET** `/user/:userId/chats`

Returns the chats in which the specified user is a member, including
chat information and member IDs.

Example:

``` text
GET /api/user/USER_UUID/chats
```

### 7. Create Group Chat

**POST** `/chat/group/create`

Creates a group chat. The creator is added as an administrator.
`memberIds` contains the other users to add; the creator is included
automatically. The group requires at least three members in total.

Request body:

``` json
{
  "name": "Project Team",
  "creatorId": "CREATOR_UUID",
  "memberIds": [
    "USER_B_UUID",
    "USER_C_UUID"
  ]
}
```

### 8. Add Group Members

**POST** `/chat/:chatId/members`

Adds users to a group chat. The requester must be a group administrator.

Request body:

``` json
{
  "requesterId": "ADMIN_UUID",
  "memberIds": [
    "USER_D_UUID"
  ]
}
```

### 9. Remove Group Member

**DELETE** `/chat/:chatId/members/:userId`

Removes a member from a group chat. The requester must be an
administrator. The target user ID is supplied in the URL.

Request body:

``` json
{
  "requesterId": "ADMIN_UUID"
}
```

### 10. Edit Message

**PATCH** `/chat/:chatId/message/:messageId`

Edits a message. Only the original sender can edit it.

Request body:

``` json
{
  "senderId": "SENDER_UUID",
  "text": "Updated message text"
}
```

### 11. Delete Message

**DELETE** `/chat/:chatId/message/:messageId`

Soft-deletes a message. Only the original sender can delete it.

Request body:

``` json
{
  "senderId": "SENDER_UUID"
}
```

------------------------------------------------------------------------

## Getting Started

### Prerequisites

Make sure you have the following:

-   Node.js and npm installed.
-   A PostgreSQL database. This project was configured to use Neon.
-   A Firebase project with Cloud Firestore enabled.
-   A Firebase service account for server-side access.
-   Git.

### 1. Clone the repository

``` bash
git clone https://github.com/Jayakrishnank2001/chat-backend-postgres-firebase
cd chat-backend
```

### 2. Install dependencies

``` bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a
reference.

``` bash
cp .env.example .env
```

Add your PostgreSQL and Firebase credentials to `.env`. See [Environment
Variables](#environment-variables).

### 4. Generate the Prisma client

``` bash
npx prisma generate
```

### 5. Apply database migrations

For local development:

``` bash
npx prisma migrate dev
```

For a deployment where migrations have already been created and
committed:

``` bash
npx prisma migrate deploy
```

### 6. Seed sample users

``` bash
npm run seed
```

The seed script upserts the sample users used for local API testing. If
you use a different database, run the seed command and use the resulting
user IDs in your requests.

### 7. Start the development server

``` bash
npm run dev
```

The API will be available at:

``` text
http://localhost:3000/api
```

------------------------------------------------------------------------

## Environment Variables

The application expects the following variables in `.env`:

  -----------------------------------------------------------------------
  Variable                            Description
  ----------------------------------- -----------------------------------
  `PORT`                              Server port. Defaults to `3000` in
                                      local development.

  `NODE_ENV`                          Application environment, such as
                                      `development` or `production`.

  `DATABASE_URL`                      Neon pooled PostgreSQL connection
                                      string used by the application.

  `DIRECT_URL`                        Direct PostgreSQL connection string
                                      used by Prisma migrations.

  `FIREBASE_PROJECT_ID`               Firebase project ID.

  `FIREBASE_CLIENT_EMAIL`             Service account client email.

  `FIREBASE_PRIVATE_KEY`              Service account private key.
  -----------------------------------------------------------------------

Example `.env.example`:

``` env
PORT=3000
NODE_ENV=development

DATABASE_URL="YOUR_NEON_POOLED_CONNECTION_STRING"
DIRECT_URL="YOUR_NEON_DIRECT_CONNECTION_STRING"

FIREBASE_PROJECT_ID="YOUR_FIREBASE_PROJECT_ID"
FIREBASE_CLIENT_EMAIL="YOUR_FIREBASE_SERVICE_ACCOUNT_EMAIL"
FIREBASE_PRIVATE_KEY="YOUR_FIREBASE_PRIVATE_KEY"
```

------------------------------------------------------------------------

## Database Setup and Migrations

Prisma manages the PostgreSQL schema and migrations.

Useful commands:

``` bash
# Validate the Prisma schema
npx prisma validate

# Generate Prisma Client
npx prisma generate

# Create and apply a development migration
npx prisma migrate dev --name migration_name

# Apply existing migrations in production
npx prisma migrate deploy
```

The Prisma configuration uses `DIRECT_URL` for migrations, while the
application connects through `DATABASE_URL`.

------------------------------------------------------------------------

## Seeding Sample Users

The project includes a seed script to create or update sample users.

``` bash
npm run seed
```

Use the user IDs from your database when testing the endpoints. The API
does not create user accounts; the users must already exist in
PostgreSQL.

------------------------------------------------------------------------

## Running the Application

Available npm scripts:

  Command           Description
  ----------------- ------------------------------------------------------
  `npm run dev`     Starts the development server with automatic reload.
  `npm run build`   Compiles the TypeScript project into `dist/`.
  `npm start`       Starts the compiled application.
  `npm run seed`    Seeds sample users into PostgreSQL.

To verify the production TypeScript build:

``` bash
npm run build
```

------------------------------------------------------------------------

## Postman Collection

A Postman collection is included in:

``` text
postman/chat-backend.postman_collection.json
```

Import this file into Postman to test the APIs.

Configure a Postman environment with these variables:

  Variable        Description
  --------------- --------------------------------------------------------
  `baseUrl`       API base URL, for example `http://localhost:3000/api`.
  `userAId`       ID of the first seeded user.
  `userBId`       ID of the second seeded user.
  `userCId`       ID of another seeded user.
  `chatId`        Direct chat ID.
  `groupChatId`   Group chat ID.
  `messageId`     Message ID.
  `newMemberId`   User ID to add to a group.

The collection includes request definitions and scripts that save
selected IDs from API responses for subsequent requests. Set `baseUrl`
to the deployed API URL when testing the hosted application.

------------------------------------------------------------------------

## Error Handling

The API uses centralized Express error-handling middleware and a
not-found middleware for unknown routes.

The service layer checks important business rules, including:

-   Whether the requested chat exists.
-   Whether a user belongs to the chat before performing member-only
    actions.
-   Whether a message exists before reading, editing, or deleting it.
-   Whether the requester has the required group administrator role.
-   Whether the message sender is authorized to edit or delete that
    message.
-   Whether required message text and request values are valid.

Errors are returned through the common API error-handling flow.

------------------------------------------------------------------------

## Design Decisions

### Preventing duplicate direct chats

A canonical `directKey` is generated from the two user IDs in a
consistent order. The unique database constraint ensures that the same
pair of users cannot create duplicate direct chat records, regardless of
the order in which their IDs are supplied.

### Separating relational and message data

PostgreSQL is used for entities and relationships that benefit from
relational constraints. Firestore is used for message documents and chat
metadata.

### Soft deletion

Deleting a message does not physically remove its Firestore document.
Instead, the message is marked as deleted and its text is removed. This
keeps the message record available for the chat history.

### Group permissions

Group membership records have roles. The creator is assigned the `ADMIN`
role, while other members are assigned `MEMBER`. Group membership
management is restricted to administrators.

------------------------------------------------------------------------

## Notes

-   This project is a backend API assignment; it does not include a
    frontend client.
-   User records are expected to exist in PostgreSQL before creating
    chats.
-   Firebase Admin credentials are required for Firestore access.
-   The Postman collection is provided to make endpoint testing easier.