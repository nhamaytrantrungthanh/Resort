# Security Specification: Azure Pearl Blog

## Data Invariants
- A blog post must have a valid title, content, and category.
- Only admins can create, update, or delete blog posts.
- Anyone (including unauthenticated users) can read blog posts.
- Blog posts must be under 1MB (standard Firestore limit).
- `authorId` must match the creator's UID.
- `createdAt` and `updatedAt` must be server-generated timestamps.

## The "Dirty Dozen" Payloads (Blocked)
1. **Identity Spoof**: An unauthenticated user tries to create a blog post.
2. **Identity Spoof**: A standard user (not in `admins`) tries to create a blog post.
3. **Identity Spoof**: An admin tries to set `authorId` to another user's UID.
4. **Integrity Breach**: Creating a blog post without a `title` or `content`.
5. **Integrity Breach**: Creating a blog post with a massive 10MB `content` string (blocked by string size validation).
6. **Integrity Breach**: Updating the `authorId` of an existing post.
7. **Integrity Breach**: Updating `createdAt` timestamp.
8. **Resource Poisoning**: Using a document ID longer than 128 chars.
9. **State Shortcutting**: Trying to set a `status` field that isn't defined in the schema (if applicable).
10. **Query Scraping**: Attempting to list blogs without proper filtering (though blogs are public here, the rule will still check resource data).
11. **Malicious Update**: An admin trying to update an immutable field.
12. **Malicious Update**: Updating a post with a non-string `category`.
