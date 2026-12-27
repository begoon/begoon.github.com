# Python formatting

Always format Python (`.py`) files with Black after creating or modifying them.
Run Black through `uvx` with a line length of 80:

```sh
uvx black --line-length 80 <files>
```

# Hidden posts

Old posts are hidden, never deleted, so their URLs keep working.

- To hide a post, add `unlisted: yes` to its header (`@unlisted: yes` for
  directory-style posts with `@` headers), then rebuild with `just build`. The
  engine still publishes the page but leaves it out of the index, the search
  and the Atom feed.
- Always hide a post in both languages when it has a translation.
- Hide in rounds agreed with the author, and record each round as its own
  section in `HIDDEN.md` (the reason and a table of posts per language).

# Links to the closed English blog

`meta-coding.blogspot.com` (the old English blog) is closed for visitors, so
commit `245c2f5b7` (2026-12-27) removed all links to it. The `blogspot:` headers
in the posts stay: Disqus finds the comments by them, never remove them.

To bring the links back if the blog becomes public again:

1. In `process_post` in `_engine/main.go`, remove the `if m[1] == "meta-coding"`
   block that deletes `blogspot_url`. This restores the "Original post" links in
   49 English posts.
2. Restore the other links from the history, if needed: the "Blogs" section in
   `_engine/_site/english/projects/index.markdown`, and the "English" links in
   `_engine/_site/norcpu/norcpu.html` and `norcpu2.html` (these now open the same
   posts on this site). See them with `git show 245c2f5b7 -- _engine`.
3. Rebuild with `just build`.

`git revert 245c2f5b7` does the same in one step, but it can conflict in the
generated pages if they have changed since. In that case follow the steps above.
