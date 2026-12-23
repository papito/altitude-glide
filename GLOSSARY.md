# Glide

The mobile app for Altitude. Glide uses Altitude's terms as Altitude's [glossary](https://github.com/papito/altitude/blob/trunk/CONTEXT.md) defines them; only the terms that Glide adds are here.

## Language

**Glide**:
The phone app for finding and viewing the photos and videos on an Altitude server.
_Avoid_: Client (in Altitude's docs, a person a photographer shares with), Mobile client, Companion app

**Explore**:
The tab that lists a Library's folders, albums, People and Locations.
_Avoid_: Browse (in Altitude, the view of the sorted Library), Collections

**Smaller copy**:
What Glide shares or saves in place of a photo's original: a phone-size image that shows the photo's Edit, if it has one, and carries no location data. A Video has none.
_Avoid_: Preview, Display image (both are Altitude's), Thumbnail, Compressed version

**Glide API**:
The routes that an Altitude server keeps for Glide, whose changes only ever add. Altitude's other JSON routes serve its web app and are not part of it.
_Avoid_: Mobile API, Public API

**API level**:
The whole number by which a server says how much of the **Glide API** it has. Each addition raises it by one.
_Avoid_: API version, Feature level; Release version (Altitude's own, which Glide only shows)
