# NPC and Cop Voice Pack

GraveGain 3dD now has a recorded MP3 for each of its 500 existing NPC and cop dialogue lines. The clips use all 11 OpenAI TTS voices other than Ash and Marin: alloy, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse, and cedar. Each preset receives 45 or 46 clips.

Voice categories and source dialogue are in [npc-lines.js](../games/gravegain3dD/npc-lines.js). Each NPC keeps one voice preset from its stable voice seed. The game fetches one clip only when an NPC speaks; the audio bank is not preloaded at startup.

- [Listen to a short sample of all 11 voices](voice-audio/npc-cop-voice-preview.mp3)
- [Download the 500 clips and manifest](voice-audio/npc-cop-voice-clips.zip)
- Game audio folder: `games/gravegain3dD/audio/npc-voice-lines/`
