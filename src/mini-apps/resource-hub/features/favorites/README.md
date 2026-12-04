# Favorites feature

Favorites are stored on each resource as `isFavorite`. The resource actions own
the secure toggle; the Favorites view filters the workspace snapshot on the client.
No extra database collection or duplicate query is needed.
