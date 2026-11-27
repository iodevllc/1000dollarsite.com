<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
<xsl:output method="html" encoding="UTF-8" indent="yes"/>
<xsl:template match="/">
<html><head><title>XML Sitemap — $1000 Websites</title><meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>:root{color-scheme:light dark}body{font:15px/1.6 system-ui,sans-serif;margin:0;padding:2rem;background:#FBF6EE;color:#1C1915}@media(prefers-color-scheme:dark){body{background:#14120F;color:#F5EEE3}td,th{border-color:#3A352D!important}}h1{font-family:Georgia,serif}table{border-collapse:collapse;width:100%;max-width:1000px}th,td{text-align:left;padding:.5rem .75rem;border-bottom:1px solid #E6DCCB}a{color:#FF5B2E}</style></head>
<body><h1>$1000 Websites XML Sitemap</h1><p>This sitemap is for search engines. Humans may prefer the <a href="/sitemap/">HTML sitemap</a>.</p>
<xsl:if test="s:sitemapindex"><table><tr><th>Sitemap</th><th>Last modified</th></tr>
<xsl:for-each select="s:sitemapindex/s:sitemap"><tr><td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td><td><xsl:value-of select="substring(s:lastmod,1,10)"/></td></tr></xsl:for-each></table></xsl:if>
<xsl:if test="s:urlset"><p><xsl:value-of select="count(s:urlset/s:url)"/> URLs</p><table><tr><th>URL</th><th>Priority</th><th>Change freq.</th><th>Last modified</th></tr>
<xsl:for-each select="s:urlset/s:url"><tr><td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td><td><xsl:value-of select="s:priority"/></td><td><xsl:value-of select="s:changefreq"/></td><td><xsl:value-of select="substring(s:lastmod,1,10)"/></td></tr></xsl:for-each></table></xsl:if>
</body></html>
</xsl:template>
</xsl:stylesheet>
