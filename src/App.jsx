import { Routes, Route, Navigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import TabsBar from './components/TabsBar.jsx';
import Page from './pages/Page.jsx';
import SideBar from "./components/SideBar.jsx";
import Header from "./components/Header.jsx";

const TABS = [
    { id: 't1', title: 'Dashboard', iconsUrl: 'dashboard.svg', url: '/dashboard' },
    { id: 't2', title: 'Banking', iconsUrl: 'banking.svg', url: '/banking' },
    { id: 't3', title: 'Telefonie', iconsUrl: 'telefonie.svg', url: '/telefonie' },
    { id: 't4', title: 'Accounting', iconsUrl: 'accounting.svg', url: '/accounting' },
    { id: 't5', title: 'Verkauf', iconsUrl: 'verkauf.svg', url: '/verkauf' },
    { id: 't6', title: 'Statistik', iconsUrl: 'statistik.svg', url: '/statistik' },
    { id: 't7', title: 'Post Office', iconsUrl: 'postOffice.svg', url: '/post-office' },
    { id: 't8', title: 'Administration', iconsUrl: 'administration.svg', url: '/administration' },
    { id: 't9', title: 'Help', iconsUrl: 'help.svg', url: '/help' },
    { id: 't10', title: 'Warenbestand', iconsUrl: 'warenbestand.svg', url: '/warenbestand' },
    { id: 't11', title: 'Auswahllisten', iconsUrl: 'auswahllisten.svg', url: '/auswahllisten' },
    { id: 't12', title: 'Einkauf', iconsUrl: 'einkauf.svg', url: '/einkauf' },
    { id: 't13', title: 'Rechn', iconsUrl: 'rechn.svg', url: '/rechn' },
    { id: 't14', title: 'Lagerverwaltung', iconsUrl: 'lagerverwaltung.svg', url: '/lagerverwaltung' },
];

export default function App() {
    return (
        <Box sx={{display: 'flex', flexDirection: 'row', width: '100%', height: '100%'}}>
            <SideBar />
            <Box sx={{display: 'flex', flexDirection: 'column', width: '100%', height: '95vh'}}>
                <Header />
                <TabsBar tabs={TABS} />
                <Box sx={{ width: '100%', height: '100%' }}>
                    <Routes>
                        <Route path="/" element={<Navigate to="/home" replace />} />
                        {TABS.map(t => (
                            <Route key={t.id} path={t.url} element={<Page title={t.title} />} />
                        ))}
                        <Route path="*" element={<div>404</div>} />
                    </Routes>
                </Box>
            </Box>
        </Box>
    );
}
