import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Layers,
  Menu,
  Moon,
  Plus,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { ActiveView, StudyDeck, StudyFolder } from '../types/quizzedlet.ts';
import { buildDeckTree, type DeckTreeNode } from '../utils/deckHierarchy.ts';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onOpenNewDeck: (opts?: { folderId?: string | null; parentDeckId?: string | null }) => void;
  folders: StudyFolder[];
  decks: StudyDeck[];
  activeDeckId: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
  onCreateFolder: (name: string) => StudyFolder;
  onDeleteFolder: (folderId: string) => void;
}

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'study', label: 'Study' },
  { id: 'backends', label: 'Backends' },
  { id: 'updater', label: 'Self-Updater' },
  { id: 'spec', label: 'Dec 2026 Spec' },
  { id: 'builds', label: 'EXE & APK' },
];

export function TopBar({
  activeView,
  onSelectView,
  onOpenNewDeck,
  folders,
  decks,
  activeDeckId,
  darkMode,
  onToggleDarkMode,
  onSelectDeck,
  onDeleteDeck,
  onCreateFolder,
  onDeleteFolder,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studySubmenuOpen, setStudySubmenuOpen] = useState(true);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const folderGroups = useMemo(() => buildDeckTree(folders, decks), [folders, decks]);

  const handleNavClick = (view: ActiveView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  const handleMobileStudyToggle = () => {
    if (activeView !== 'study') {
      onSelectView('study');
      setStudySubmenuOpen(true);
      return;
    }
    setStudySubmenuOpen((prev) => !prev);
  };

  const handleMobileSelectDeck = (deckId: string) => {
    onSelectDeck(deckId);
    setMobileMenuOpen(false);
  };

  const handleMobileNewDeck = (opts?: { folderId?: string | null; parentDeckId?: string | null }) => {
    setMobileMenuOpen(false);
    onOpenNewDeck(opts);
  };

  const handleCreateMobileFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onCreateFolder(clean);
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const renderMobileDeckNode = (node: DeckTreeNode) => {
    const { deck, depth, children } = node;
    const isSelected = activeView === 'study' && deck.id === activeDeckId;
    const indentPx = Math.min(depth, 3) * 14;

    return (
      <li key={deck.id}>
        <div
          style={{ paddingLeft: `${12 + indentPx}px` }}
          className={`flex items-center justify-between gap-1 rounded-lg pr-1.5 transition-colors ${
            isSelected
              ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
          }`}
        >
          <button
            type="button"
            onClick={() => handleMobileSelectDeck(deck.id)}
            className="flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 py-1.5 text-left"
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-medium">{deck.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {deck.flashcards.length} cards · {deck.quiz.length} quiz
              </div>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                handleMobileNewDeck({
                  folderId: deck.folderId ?? null,
                  parentDeckId: deck.id,
                })
              }
              aria-label={`Add subdeck under '${deck.title}'`}
              title="Add subdeck"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-blue-100/70 hover:text-blue-700 dark:hover:bg-blue-950 dark:hover:text-blue-300"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteDeck(deck.id)}
              aria-label={`Delete deck '${deck.title}'`}
              title="Delete deck"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {children.length > 0 && (
          <ul className="mt-0.5 space-y-0.5 border-l border-slate-200 pl-1 dark:border-slate-800" style={{ marginLeft: `${16 + indentPx}px` }}>
            {children.map((child) => renderMobileDeckNode(child))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('study')}
          className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-white"
        >
          Ontos
        </button>

        {/* Zone 2: Clean single-line navigation links (Desktop lg+) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile/Tablet Hamburger Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenNewDeck()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Deck</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Compact Tablet Navigation Drawer with expandable Study Folders & Decks submenu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;

              if (item.id === 'study') {
                return (
                  <div key={item.id} className="rounded-lg">
                    <button
                      type="button"
                      onClick={handleMobileStudyToggle}
                      aria-expanded={studySubmenuOpen}
                      aria-controls="mobile-study-submenu"
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>Study</span>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          ({decks.length})
                        </span>
                      </span>
                      {studySubmenuOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>

                    {studySubmenuOpen && (
                      <div
                        id="mobile-study-submenu"
                        role="region"
                        aria-label="Study folders and decks"
                        className="mt-1.5 ml-2 space-y-2 border-l-2 border-slate-200 pl-2.5 pb-1 dark:border-slate-800"
                      >
                        {/* Submenu quick actions */}
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Folders &amp; Decks
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setCreatingFolder((prev) => !prev)}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <FolderPlus className="h-3 w-3" aria-hidden="true" />
                              <span>Folder</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMobileNewDeck()}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-blue-700 px-2 text-[11px] font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                              <span>Add Deck</span>
                            </button>
                          </div>
                        </div>

                        {creatingFolder && (
                          <form
                            onSubmit={handleCreateMobileFolder}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={newFolderName}
                              onChange={(e) => setNewFolderName(e.target.value)}
                              placeholder="New course folder…"
                              aria-label="New course folder name"
                              className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              className="rounded bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800 dark:bg-blue-600"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel creating folder"
                              onClick={() => {
                                setCreatingFolder(false);
                                setNewFolderName('');
                              }}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        )}

                        {decks.length === 0 && folders.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center dark:border-slate-800">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              No decks yet.
                            </p>
                            <button
                              type="button"
                              onClick={() => handleMobileNewDeck()}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 dark:bg-blue-600"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add Study Deck</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {folderGroups.map((group) => {
                              const groupKey = group.folder?.id ?? '__unfiled__';
                              const isCollapsed = Boolean(collapsedFolders[groupKey]);
                              return (
                                <section
                                  key={groupKey}
                                  aria-label={group.folder ? group.folder.name : 'Unfiled Decks'}
                                >
                                  <div className="flex items-center justify-between gap-1 rounded-md bg-slate-50 px-2 py-1.5 dark:bg-slate-900/70">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCollapsedFolders((prev) => ({
                                          ...prev,
                                          [groupKey]: !prev[groupKey],
                                        }))
                                      }
                                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                                    >
                                      {isCollapsed ? (
                                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                      ) : (
                                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                      )}
                                      {group.folder ? (
                                        isCollapsed ? (
                                          <Folder className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                                        ) : (
                                          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                                        )
                                      ) : (
                                        <Layers className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                      )}
                                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                                        {group.folder ? group.folder.name : 'Unfiled Decks'}
                                      </span>
                                      <span className="shrink-0 font-mono text-[11px] text-slate-400">
                                        ({group.totalDecks})
                                      </span>
                                    </button>
                                    <div className="flex shrink-0 items-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleMobileNewDeck({
                                            folderId: group.folder?.id ?? null,
                                            parentDeckId: null,
                                          })
                                        }
                                        aria-label={
                                          group.folder
                                            ? `Add deck to ${group.folder.name}`
                                            : 'Add unfiled deck'
                                        }
                                        className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                      {group.folder && (
                                        <button
                                          type="button"
                                          onClick={() => onDeleteFolder(group.folder!.id)}
                                          aria-label={`Delete folder '${group.folder.name}'`}
                                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {!isCollapsed && (
                                    group.roots.length > 0 ? (
                                      <ul className="mt-1 space-y-0.5">
                                        {group.roots.map((node) => renderMobileDeckNode(node))}
                                      </ul>
                                    ) : (
                                      <div className="px-6 py-2 text-xs text-slate-400 dark:text-slate-500">
                                        No decks yet —{' '}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleMobileNewDeck({
                                              folderId: group.folder?.id ?? null,
                                              parentDeckId: null,
                                            })
                                          }
                                          className="font-medium text-blue-700 hover:underline dark:text-blue-400"
                                        >
                                          add deck
                                        </button>
                                      </div>
                                    )
                                  )}
                                </section>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {/* Mobile Theme Toggle */}
            <div className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                {darkMode ? (
                  <>
                    <Sun className="h-4 w-4" aria-hidden="true" />
                    <span>Switch to Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4" aria-hidden="true" />
                    <span>Switch to Dark Theme</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
