# Examples

Importable n8n workflows that use the Upload Post node. To use one:
in n8n, open **Workflows → Import from File**, choose the JSON file,
then select your Upload Post credential on the Upload Post node.

## Cross-post a short video

`cross-post-short-video.json` — publish one short video to Instagram,
YouTube and TikTok in a single run.

1. Import the workflow and select your Upload Post credential.
2. In **Edit video details**, replace `videoUrl` with a direct link to
   your video file and set your `title`.
3. In the **Upload Post** node, replace
   `YOUR_UPLOAD_POST_PROFILE_NAME` with your Upload-Post profile name
   (or pick the profile from the User Identifier list).
4. Execute the workflow. `waitForCompletion` is on, so the node waits
   for the upload result instead of returning immediately.

Notes:

- The title is required for YouTube; it is sent from
  **Additional Fields → Title / Main Content**.
- To post at a fixed time instead of immediately, add
  **Additional Fields → Scheduled Date** (and Timezone) in the
  Upload Post node.
- To publish to fewer platforms, remove entries from
  **Platform Names or IDs**.
