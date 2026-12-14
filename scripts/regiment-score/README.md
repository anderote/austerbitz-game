# Austerbitz · Orchestra

The built-in orchestra plays 17 stereo instrumental pieces with a combined running time of 23 minutes. Press **Shift + M** to open the programme. The player can follow the changing campaign programme or repeat any piece. The arrangements and performances were made for this game. All 17 masters are instrumental. The optional personal library stays separate from the game score.

| Piece | Musical source |
| --- | --- |
| La Marseillaise | Claude Joseph Rouget de Lisle, [melody](https://www.maisondelaradioetdelamusique.fr/sites/default/files/prim_linked_media/11_La_Marseillaise.pdf) |
| Le Chant du départ | Étienne Nicolas Méhul, [melody](https://www.opera-comique.com/sites/default/files/2021-12/2016_Operaoke_etiennenicolasmehul-lechantdudepart.pdf) |
| La Carmagnole | Traditional, [Chants révolutionnaires, p. 4](https://pandor.ube.fr/pleade/functions/ead/detached/BMP/brb9076.pdf#page=4) |
| Ah ! Ça ira | Bécourt, [melody](https://www.profs-edition.com/uploads/extrait_pdf/ah-ca-ira-extrait.pdf#page=3) |
| Veillée de Borodino | Original variations quoting the opening calls in François-Joseph Gossec’s [Marche lugubre, RH 617](https://music-web2.ucsd.edu/~jpasler/wp/wp-content/uploads/2023/02/002-Chapter-2-Composing-the-Citizen.pdf#page=33) |
| Marche de Marengo | Variations on the historical tune of the [Marche consulaire](https://ressources.batterie-fanfare.fr/sites/default/files/documents/compositions/La%20marche%20consulaire.pdf), with a new trio in F-sharp minor |
| Fanchon | Traditional, [single-line melody](https://www.klingendebruecke.de/wp-content/uploads/2020/11/0935_Amisilfautfa_1_fra.pdf) |
| Le Chant du 14 juillet | François-Joseph Gossec, variations on the prelude in [Trois chants du 14 juillet, Sibley Music Library](https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=26565&versionNumber=1), scan pp. 15–16 |
| Chanson de l’oignon | Traditional, [single-line melody](https://commons.wikimedia.org/wiki/File%3AChanson_de_l%27oignon.png), with a 6/8 verse and 2/4 refrain |
| Les sables de Rosette | Original for the Egyptian campaign. A clarinet leads over a string ostinato. |
| Au bivouac | Original waltz for the army camp, with pizzicato strings and a horn solo. |
| Veillons au salut de l’Empire | Nicolas Dalayrac. [Melody](https://www.partitions-domaine-public.fr/pdf/23834/revolution-veillons-au-salut-de-l-empire.html) and [song history](https://www.defense.gouv.fr/terre/mieux-nous-connaitre/traditions-larmee-terre/carnet-chants-larmee-terre/veillons-au-salut-lempire). |
| Partant pour la Syrie | Traditionally attributed to Hortense de Beauharnais. [Tune](https://www.partitions-domaine-public.fr/pdf/18092/alexandre-de-laborde-hortense-de-beauharnais-partant-pour-la-syrie.html) and [background](https://www.napoleon.org/magazine/plaisirs-napoleoniens/partant-pour-la-syrie-ou-le-beau-dunois/). The horns answer the verse in an original trio. |
| Cadet Rousselle | [Traditional air](https://www.partitions-domaine-public.fr/pdf/11580/cadet-rousselle.html). Short instrumental replies follow the refrain. |
| Malbrough s’en va-t-en guerre | [Traditional song](https://catalogue.bnf.fr/ark%3A/12148/cb17319726n). The [melody](https://www.gmajormusictheory.org/Freebies/Level3/3MalbroughSEnVa/3MalbroughSEnVa.pdf) returns after a new minor variation. |
| Au clair de la lune | [Traditional tune](https://www.partitions-domaine-public.fr/pdf/7/comptine-au-clair-de-la-lune.html), with a variation for solo cello and clarinet. |
| Les tambours du régiment | Original quick march. The two halves of the band exchange four-bar calls. |

The orchestra uses [VS Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) instrument samples by Sam Gossner and Simon Dalzell, edited by Elan Hickler / Soundemote ([CC0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE)).

## Optional music build

Both the website and the offline build use the committed masters in `src/regiment/music`. The game doesn't need a network connection, sample library or music rendering tools.

To change the arrangement, edit `pieces.py`, `book_two.py` or `book_three.py` and run `python3 scripts/regiment-score/pieces.py` with Python 3.10+, NumPy, SciPy, curl and ffmpeg with libmp3lame installed. The first run downloads only the specified samples into `~/.cache/last-regiment/vsco` and verifies their Git blob IDs. Use `--cache` or `--out` to select other locations. Keep the in-game beat, cue and duration metadata in `src/regiment/music.ts` consistent when changing tempo or score length.

Pass track names to render selected pieces, for example `python3 scripts/regiment-score/pieces.py bivouac oignon`.
