import {Grid} from "@mui/material";

export default function Page({ title }) {
    return (
        <Grid sx={{ margin: '20px', padding: '20px', backgroundColor: '#FEFEFE', height: '100%', borderRadius: '6px' }}>
            Сторінка: {title}
        </Grid>
    );
}
