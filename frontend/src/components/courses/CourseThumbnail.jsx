import dataCover from '../../assets/courses/data_analytics.svg';
import webCover from '../../assets/courses/desarrollo_web.svg';
import designCover from '../../assets/courses/diseno_grafico.svg';
import excelCover from '../../assets/courses/excel.svg';
import aiCover from '../../assets/courses/Inteligencia_artificial.svg';
import uxuiCover from '../../assets/courses/uxui.svg';
import defaultCoverImg from '../../assets/illustrations/placeholders.svg';

const LOCAL_COVERS = [
    { image: dataCover, variant: 'course-cover-data', match: (text) => text.includes('data') || text.includes('analitica') || text.includes('analytics') },
    { image: webCover, variant: 'course-cover-web', match: (text) => text.includes('desarrollo web') || text.includes('sitio web') },
    { image: designCover, variant: 'course-cover-design', match: (text) => text.includes('diseno grafico') || text.includes('diseño gráfico') || text.includes('diseño') },
    { image: excelCover, variant: 'course-cover-data', match: (text) => text.includes('excel') || text.includes('dashboards') },
    { image: aiCover, variant: 'course-cover-ai', match: (text) => text.includes('inteligencia artificial') || text.includes('automatizacion') || text.includes('vibe coding') },
    { image: uxuiCover, variant: 'course-cover-ux', match: (text) => text.includes('ux/ui') || text.includes('ux') || text.includes('diseno') },
];
const DEFAULT_COVER = {
    image: defaultCoverImg,
    variant: 'course-cover-web',
};

function getLocalCover(course) {
    const text = `${course?.title || ''} ${course?.category?.name || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    return LOCAL_COVERS.find((cover) => cover.match(text)) || DEFAULT_COVER || null;
}

export default function CourseThumbnail({ course, className = '' }) {
    if (course?.imageUrl) {
        return (
            <div className={`course-thumbnail course-thumbnail-image ${className}`.trim()}>
                <img src={course.imageUrl} alt={`Imagen del curso ${course.title}`} loading="lazy" />
            </div>
        );
    }

    const cover = getLocalCover(course);

    if (!cover) {
        return (
            <div className={`course-thumbnail course-thumbnail-fallback ${className}`.trim()} aria-hidden="true">
                <span>SKILLUP</span>
                <strong>{course?.title?.slice(0, 1)?.toUpperCase() || 'S'}</strong>
            </div>
        );
    }

    return (
        <div className={`course-thumbnail ${cover.variant} ${className}`.trim()} aria-hidden="true">
            {/* <span className="course-thumbnail-kicker">{course?.category?.name}</span> */}
            {/* <span className="course-thumbnail-title">{course?.category?.name}</span> */}
            <img src={cover.image} alt="" loading="lazy" />
        </div>
    );
}
