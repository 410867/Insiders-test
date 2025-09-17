import * as React from 'react';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useLocation, useNavigate } from 'react-router-dom';
import { Typography } from '@mui/material';

const LS_KEY = 'tabs.layout.v1';

const reorder = (list, startIndex, endIndex) => {
    const result = Array.from(list);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    return result;
};

const loadLayout = () => {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed?.order) || !Array.isArray(parsed?.pinned)) return null;
        return parsed;
    } catch {
        return null;
    }
};

const saveLayout = (pinned, items) => {
    try {
        const order = items.map((t) => t.id);
        localStorage.setItem(LS_KEY, JSON.stringify({ pinned, order }));
    } catch {}
};

const reconcileTabsWithLayout = (tabs, layout) => {
    const byId = Object.fromEntries(tabs.map((t) => [t.id, t]));
    const allIds = tabs.map((t) => t.id);

    const pinned = (layout?.pinned ?? []).filter((id) => byId[id]);
    const orderSaved = (layout?.order ?? []).filter((id) => byId[id]);

    const missing = allIds.filter((id) => !orderSaved.includes(id));
    const finalOrder = [...orderSaved, ...missing];

    const pinnedSet = new Set(pinned);
    const pinnedItems = pinned.map((id) => byId[id]).filter(Boolean);
    const restItems = finalOrder
        .filter((id) => !pinnedSet.has(id))
        .map((id) => byId[id])
        .filter(Boolean);

    return {
        pinned,
        items: [...pinnedItems, ...restItems],
    };
};

export default function TabsBar({ tabs, onReorder }) {
    const initial = React.useMemo(() => reconcileTabsWithLayout(tabs, loadLayout()) ?? { pinned: [], items: tabs }, [tabs]);

    const [items, setItems] = React.useState(initial.items);
    const [pinned, setPinned] = React.useState(initial.pinned);

    React.useEffect(() => {
        const layout = loadLayout();
        const { pinned: p, items: it } = reconcileTabsWithLayout(tabs, layout) ?? { pinned: [], items: tabs };
        setPinned(p);
        setItems(it);
    }, [tabs]);

    React.useEffect(() => {
        saveLayout(pinned, items);
    }, [pinned, items]);

    const [menuState, setMenuState] = React.useState({
        open: false,
        tabId: null,
        anchorPosition: null,
    });

    const openContextMenu = (event, tabId) => {
        event.preventDefault();
        setMenuState({
            open: true,
            tabId,
            anchorPosition: { top: event.clientY, left: event.clientX },
        });
    };
    const closeContextMenu = () => setMenuState({ open: false, tabId: null, anchorPosition: null });

    const displayItems = React.useMemo(() => {
        const byId = Object.fromEntries(items.map((t) => [t.id, t]));
        const pinnedItems = pinned.map((id) => byId[id]).filter(Boolean);
        const pinnedSet = new Set(pinned);
        const restItems = items.filter((t) => !pinnedSet.has(t.id));
        return [...pinnedItems, ...restItems];
    }, [items, pinned]);

    const isPinned = React.useCallback((id) => pinned.includes(id), [pinned]);

    const { pathname } = useLocation();
    const navigate = useNavigate();
    const value = React.useMemo(() => {
        const i = displayItems.findIndex((t) => pathname.startsWith(t.url));
        return i === -1 ? 0 : i;
    }, [pathname, displayItems]);
    const handleChange = (_e, newIndex) => navigate(displayItems[newIndex].url);

    const draggingRef = React.useRef(false);
    const draggingIdRef = React.useRef(null);
    const overIdRef = React.useRef(null);

    const [isMoving, setIsMoving] = React.useState(false);
    const [draggingId, setDraggingId] = React.useState(null);
    const [overId, setOverId] = React.useState(null);

    const onDragStart = (e, id) => {
        if (isPinned(id)) return;
        draggingRef.current = true;
        draggingIdRef.current = id;
        overIdRef.current = null;
        setIsMoving(true);
        setDraggingId(id);
        setOverId(null);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
    };

    const onDragOverTab = (e, over) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPinned(over)) return;
        if (draggingIdRef.current && isPinned(draggingIdRef.current)) return;
        overIdRef.current = over;
        setOverId(over);
    };

    const onDropTab = (e, over) => {
        e.preventDefault();
        e.stopPropagation();
        const fromId = draggingIdRef.current;
        if (!fromId || fromId === over) return;
        if (isPinned(fromId) || isPinned(over)) return;

        const pinnedSet = new Set(pinned);
        const rest = displayItems.filter((t) => !pinnedSet.has(t.id));
        const restIds = rest.map((t) => t.id);

        const fromInRest = restIds.indexOf(fromId);
        const toInRest = restIds.indexOf(over);
        if (fromInRest === -1 || toInRest === -1) return;

        const newRestIds = reorder(restIds, fromInRest, toInRest);

        const byId = Object.fromEntries(items.map((t) => [t.id, t]));
        const newItems = [
            ...pinned.map((id) => byId[id]).filter(Boolean),
            ...newRestIds.map((id) => byId[id]).filter(Boolean),
        ];
        setItems(newItems);
        onReorder?.(newItems);
    };

    const onDropEndOfList = (e) => {
        e.preventDefault();
        if (e.target !== e.currentTarget) return;
        if (overIdRef.current) return;

        const fromId = draggingIdRef.current;
        if (!fromId || isPinned(fromId)) return;

        const from = items.findIndex((t) => t.id === fromId);
        const to = items.length - 1;
        if (from === -1 || from === to) return;

        const next = reorder(items, from, to);
        const pinnedSet = new Set(pinned);
        const pinnedPart = next.filter((t) => pinnedSet.has(t.id));
        const restPart = next.filter((t) => !pinnedSet.has(t.id));
        const fixed = [...pinnedPart, ...restPart];

        setItems(fixed);
        onReorder?.(fixed);
    };

    const onDragEnd = () => {
        setTimeout(() => {
            draggingRef.current = false;
            draggingIdRef.current = null;
            overIdRef.current = null;
            setIsMoving(false);
            setDraggingId(null);
            setOverId(null);
        }, 0);
    };

    const handleTabClick = (t) => {
        if (draggingRef.current) return;
        navigate(t.url);
    };

    const pinTab = (id) => {
        if (pinned.includes(id)) return;
        const nextPinned = [...pinned, id];

        const byId = Object.fromEntries(items.map((t) => [t.id, t]));
        const pinnedSet = new Set(nextPinned);
        const newItems = [
            ...nextPinned.map((pid) => byId[pid]).filter(Boolean),
            ...items.filter((t) => !pinnedSet.has(t.id)),
        ];
        setPinned(nextPinned);
        setItems(newItems);
        onReorder?.(newItems);
        closeContextMenu();
    };

    const unpinTab = (id) => {
        if (!pinned.includes(id)) return;
        const newPinned = pinned.filter((x) => x !== id);

        const byId = Object.fromEntries(items.map((t) => [t.id, t]));
        const pinnedSet = new Set(newPinned);
        const unpinned = items.filter((t) => !pinnedSet.has(t.id) && t.id !== id);
        const target = byId[id];

        const newItems = [
            ...newPinned.map((pid) => byId[pid]).filter(Boolean),
            target,
            ...unpinned,
        ];
        setPinned(newPinned);
        setItems(newItems);
        onReorder?.(newItems);
        closeContextMenu();
    };

    return (
        <Box onDragOver={(e) => e.preventDefault()} onDrop={onDropEndOfList}>
            <Tabs
                value={value}
                onChange={handleChange}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                textColor="inherit"
                TabIndicatorProps={{ sx: { height: 2 } }}
                sx={{
                    minHeight: 48,
                    backgroundColor: '#FEFEFE',
                    fontFamily: 'Poppins, sans-serif',
                    '& .MuiTabs-indicator': {
                        top: 0,
                        bottom: 'auto',
                        height: '2px',
                        backgroundColor: '#4690E2',
                        borderTopLeftRadius: 1,
                        borderTopRightRadius: 1,
                    },
                    '& .MuiTabs-flexContainer': { alignItems: 'center', gap: 0 },
                    '& .MuiTab-root': {
                        padding: '15px 20px',
                        minHeight: 48,
                        color: '#7F858D',
                        fontSize: '14px',
                        fontWeight: 500,
                        textTransform: 'none',
                        fontFamily: '"Poppins","Segoe UI","Inter",Arial,sans-serif',
                        cursor: 'grab',
                        userSelect: 'none',
                        opacity: 1,
                    },
                    '& .MuiTab-root.Mui-selected': {
                        color: '#343434',
                        backgroundColor: '#F1F5F8',
                    },
                    '& .MuiTab-root:not(:last-of-type)': {
                        position: 'relative',
                        '&::after': {
                            content: '""',
                            position: 'absolute',
                            right: 0,
                            top: '25%',
                            height: '50%',
                            width: '1px',
                            backgroundColor: 'rgba(174, 182, 206, 0.2)',
                            pointerEvents: 'none',
                        },
                    },
                }}
            >
                {displayItems.map((t, idx) => {
                    const pinnedThis = isPinned(t.id);
                    const isDraggingThis = isMoving && draggingId === t.id;
                    const isOverThis = !isDraggingThis && overId === t.id;
                    const isSelected = value === idx;

                    const TabBody = (
                        <Tab
                            key={t.id}
                            disableRipple
                            draggable={!pinnedThis}
                            onClick={() => handleTabClick(t)}
                            onDragStart={(e) => onDragStart(e, t.id)}
                            onDragOver={(e) => onDragOverTab(e, t.id)}
                            onDrop={(e) => onDropTab(e, t.id)}
                            onDragEnd={onDragEnd}
                            onContextMenu={(e) => openContextMenu(e, t.id)}
                            icon={
                                <Box
                                    className="tabIcon"
                                    sx={{
                                        width: 16,
                                        height: 16,
                                        WebkitMask: `url(/icons/${t.iconsUrl}) no-repeat center / contain`,
                                        mask: `url(/icons/${t.iconsUrl}) no-repeat center / contain`,
                                        backgroundColor: isDraggingThis ? '#fff' : isSelected ? '#343434' : '#7F858D',
                                        transition: 'background-color .15s ease',
                                        flexShrink: 0,
                                    }}
                                />
                            }
                            label={pinnedThis ? '' : t.title}
                            iconPosition="start"
                            sx={{
                                ...(pinnedThis && { cursor: 'default', px: 1.25 }),
                                ...(isDraggingThis && {
                                    bgcolor: '#7F858D',
                                    cursor: 'grabbing',
                                    '&&': { color: '#fff' },
                                    '& .MuiTab-wrapper': { color: '#fff' },
                                    '& .tabIcon': { backgroundColor: '#fff' },
                                }),
                                ...(isOverThis && {
                                    bgcolor: '#F1F5F8',
                                    outline: '2px solid #4690E2',
                                    outlineOffset: -2,
                                }),
                            }}
                        />
                    );

                    return pinnedThis ? (
                        <Tooltip
                            key={t.id}
                            title={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Box
                                        sx={{
                                            width: 16,
                                            height: 16,
                                            WebkitMask: `url(/icons/${t.iconsUrl}) no-repeat center / contain`,
                                            mask: `url(/icons/${t.iconsUrl}) no-repeat center / contain`,
                                            backgroundColor: '#fff',
                                        }}
                                    />
                                    {t.title}
                                </Box>
                            }
                            arrow
                            placement="bottom"
                        >
                            <span>{TabBody}</span>
                        </Tooltip>
                    ) : (
                        TabBody
                    );
                })}
            </Tabs>

            <Menu
                open={menuState.open}
                onClose={closeContextMenu}
                anchorReference="anchorPosition"
                anchorPosition={
                    menuState.anchorPosition
                        ? { top: menuState.anchorPosition.top, left: menuState.anchorPosition.left }
                        : undefined
                }
                slotProps={{
                    paper: {
                        sx: {
                            fontFamily: 'Poppins, sans-serif',
                            fontWeight: 500,
                            fontSize: '14px',
                            borderRadius: 2,
                            py: 0.5,
                            boxShadow:
                                '0 10px 15px -3px rgba(0,0,0,.1), 0 4px 6px -2px rgba(0,0,0,.05)',
                        },
                    },
                }}
            >
                {menuState.tabId && !isPinned(menuState.tabId) ? (
                    <MenuItem sx={{ color: '#7F858D' }} onClick={() => pinTab(menuState.tabId)}>
                        <img src="./public/icons/secure.svg" />
                        <Typography variant="body2" sx={{ ml: 1 }}>
                            Закрепить
                        </Typography>
                    </MenuItem>
                ) : (
                    <MenuItem sx={{ color: '#7F858D' }} onClick={() => unpinTab(menuState.tabId)}>
                        <img src="./public/icons/secure.svg" />
                        <Typography variant="body2" sx={{ ml: 1 }}>
                            Открепить
                        </Typography>
                    </MenuItem>
                )}
            </Menu>
        </Box>
    );
}
