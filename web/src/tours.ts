/** Steps of the "Getting started" tours (see components/Tour.tsx). */
import type { TFunction } from "i18next";
import type { TourStep } from "./components/Tour";

export const START_TOUR = "start";
export const EDITOR_TOUR = "editor";

export const startTour = (t: TFunction): TourStep[] => [
  {
    title: t("Welcome to the bSDD Toolkit"),
    body: t("Create and edit buildingSMART Data Dictionaries (bSDD) in your browser – alone or together with others – and export them to Excel, IDS, ISO 23386 and more. This short tour shows you around."),
  },
  {
    target: "start-new",
    title: t("Start a new dictionary"),
    body: t("Begin with an empty dictionary: you enter its name, code and version and then add classes and properties."),
  },
  {
    target: "start-open",
    title: t("Open a file"),
    body: t("Continue with an existing bSDD JSON file, a project file of this app (including the information need) or a dictionary downloaded from the bSDD website."),
  },
  {
    target: "start-download",
    title: t("Download from bSDD"),
    body: t("Import a dictionary that is published on buildingSMART's bSDD and use it as a starting point for your own."),
  },
  {
    target: "start-shared",
    title: t("No account needed"),
    body: t("Every dictionary gets its own link. Send it to others and edit the dictionary together in real time. You can protect it with a password or share a read-only link."),
  },
  {
    target: "start-recent",
    title: t("Recently opened"),
    body: t("Dictionaries you opened are listed here for quick access. The list is only stored in this browser."),
  },
  {
    target: "start-prefs",
    title: t("Language and appearance"),
    body: t("Switch between English and German and between a light and a dark theme."),
  },
  {
    target: "start-help",
    title: t("That's it!"),
    body: t("Create or open a dictionary to get started – the editor has its own short tour. You can restart the tours at any time with this button."),
  },
];

export const editorTour = (t: TFunction): TourStep[] => [
  {
    title: t("The dictionary editor"),
    body: t("Here you work on your dictionary. All changes are saved automatically and everybody who has the dictionary open sees them immediately. Let's look at the most important parts."),
  },
  {
    target: "nav-overview",
    placement: "right",
    title: t("Overview"),
    body: t("The data of the dictionary, some figures and checks that point out gaps, e.g. classes without definition or unused properties."),
  },
  {
    target: "nav-classes",
    placement: "right",
    title: t("Classes"),
    body: t("The class tree: create classes, arrange them by drag and drop and give them properties. Select a class to edit its details and its properties grouped by property set."),
  },
  {
    target: "nav-groups",
    placement: "right",
    title: t("Groups of properties"),
    body: t("Reusable property sets. Link them to classes and their properties are added to these classes automatically."),
  },
  {
    target: "nav-materials",
    placement: "right",
    title: t("Materials"),
    body: t("Classes of the type material, kept apart from the other classes."),
  },
  {
    target: "nav-properties",
    placement: "right",
    title: t("Properties"),
    body: t("All properties of the dictionary with data type, unit and allowed values – and which classes use them."),
  },
  {
    target: "nav-loin",
    placement: "right",
    title: t("Information need (LOIN)"),
    body: t("Define purposes and milestones and decide which classes and properties are needed for each combination. The exports can be limited to this selection."),
  },
  {
    target: "nav-graph",
    placement: "right",
    title: t("Graph viewer"),
    body: t("Shows classes, properties and their relations as an interactive graph. You can also draw new relations there."),
  },
  {
    target: "nav-export",
    placement: "right",
    title: t("Export"),
    body: t("Export the dictionary as bSDD JSON, Excel, IDS, ISO 23386, ISO 7817-3 or Revit shared parameters."),
  },
  {
    target: "nav-shell",
    placement: "right",
    title: t("Python shell"),
    body: t("For bulk changes with Python. The code runs only in your browser; changes reach the shared dictionary only when you apply them."),
  },
  {
    target: "nav-file",
    placement: "right",
    title: t("File"),
    body: t("Save the dictionary as a file, duplicate it, restore an earlier version, change the project settings or delete it."),
  },
  {
    target: "header-search",
    title: t("Search"),
    body: t("Find classes, properties and commands quickly – also with Ctrl+K."),
  },
  {
    target: "header-undo",
    title: t("Undo and redo"),
    body: t("Undo your own changes (Ctrl+Z) and redo them (Ctrl+Y). Changes made by others are not affected."),
  },
  {
    target: "header-share",
    title: t("Share"),
    body: t("Copy the link to invite others, set a password or create a read-only link. The circles next to it show who is working on the dictionary right now."),
  },
  {
    target: "header-help",
    title: t("Getting started"),
    body: t("You can start this tour again at any time here. Have fun with your dictionary!"),
  },
];
