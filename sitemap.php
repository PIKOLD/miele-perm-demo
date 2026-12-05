<?php
/* Карта сайта для Яндекса и Google: главная, разделы и все видимые товары. Отдаётся по адресу /sitemap.xml (см. .htaccess),
   поэтому новые товары из кабинета попадают в неё сами. */
declare(strict_types=1);
require __DIR__ . '/api/seo.php';

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: no-cache');
$urls = [[SEO_BASE, '1.0'], [SEO_BASE . 'designers.html', '0.6']];
$state = seo_state();
if ($state !== null) {
    $items = seo_visible($state);
    foreach (seo_cats($state) as $c) {
        foreach ($items as $p) {
            if (($p['category'] ?? '') === $c || in_array($c, $p['also'] ?? [], true)) { $urls[] = [seo_cat_url($c), '0.8']; break; }
        }
    }
    foreach ($items as $p) $urls[] = [seo_product_url($p), '0.7'];
}
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as [$u, $pr]) echo '  <url><loc>' . htmlspecialchars($u, ENT_XML1, 'UTF-8') . '</loc><priority>' . $pr . '</priority></url>' . "\n";
echo '</urlset>' . "\n";
