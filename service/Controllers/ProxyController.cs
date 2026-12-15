// SPDX-License-Identifier: GPL-3.0-or-later

using System.Diagnostics.CodeAnalysis;
using System.Web;
using HtmlAgilityPack;
using Microsoft.AspNetCore.Mvc;

namespace Vistava.Service.Controllers;

[Route(Route)]
[ApiController]
public class ProxyController() : ControllerBase
{
    private record CachedMediaUri(Uri Uri, DateTime Time);

    public const string Route = "api/proxy";

    private const string InvalidUrlParameterMessage =
        "The URL parameter is either missing or no valid (properly encoded) HTTP/S URI.";
    private readonly TimeSpan PageMediaUrlCacheTimeout = TimeSpan.FromMinutes(60);

    private readonly string[] forwardedRequestHeaders =
    [
        "Accept",
        "Accept-Language",
        "Cache-Control",
        "If-Match",
        "If-Modified-Since",
        "If-None-Match",
        "If-Range",
        "If-Unmodified-Since",
        "Pragma",
        "Range",
        "User-Agent"
    ];
    private readonly HashSet<string> ignoredResponseHeaders =
    [
        "Connection",
        "Keep-Alive",
        "Proxy-Authenticate",
        "Proxy-Authorization",
        "TE",
        "Trailer",
        "Transfer-Encoding",
        "Upgrade"
    ];

    private readonly Dictionary<string, HttpClient> hostClients = [];

    private readonly Dictionary<string, CachedMediaUri> pageMediaUrlCache = [];

    [HttpGet("page")]
    public async Task<ActionResult> PageGet([FromQuery] string? url, CancellationToken token)
    {
        if (!TryGetHttpUri(url, out var uri))
        {
            return BadRequest(InvalidUrlParameterMessage);
        }

        var client = GetHostClient(uri.Host);
        try
        {
            using var pageRequest = new HttpRequestMessage(HttpMethod.Get, uri);
            CopyRequestHeaders(pageRequest);

            using var pageResponse = await client.SendAsync(pageRequest,
                HttpCompletionOption.ResponseHeadersRead, token);
            Response.StatusCode = (int)pageResponse.StatusCode;
            CopyResponseHeaders(pageResponse);
            await pageResponse.Content.CopyToAsync(Response.Body, token);

            return Empty;
        }
        catch (HttpRequestException exc)
        {
            return StatusCode(502, "The requested resource couldn't be loaded by the proxy " +
                $"(status code {exc.StatusCode?.ToString() ?? "unknown"}). {exc.Message}");
        }
    }

    [HttpGet("pageMedia")]
    public async Task<ActionResult> PageMediaGet([FromQuery] string? url,
        [FromQuery] string? xpath, CancellationToken token)
    {
        if (!TryGetHttpUri(url, out var uri))
        {
            return BadRequest(InvalidUrlParameterMessage);
        }

        var client = GetHostClient(uri.Host);
        try
        {
            var pageMediaUri = await ExtractMediaSrcUriFromPageAsync(client, uri, xpath ?? "", token);

            using var mediaRequest = new HttpRequestMessage(HttpMethod.Get, pageMediaUri);
            CopyRequestHeaders(mediaRequest);

            using var mediaResponse = await client.SendAsync(mediaRequest,
                HttpCompletionOption.ResponseHeadersRead, token);
            Response.StatusCode = (int)mediaResponse.StatusCode;
            CopyResponseHeaders(mediaResponse);
            await mediaResponse.Content.CopyToAsync(Response.Body, token);

            return Empty;
        }
        catch (HttpRequestException exc)
        {
            return StatusCode(502, "The requested resource couldn't be loaded by the proxy " +
                $"(status code {exc.StatusCode?.ToString() ?? "unknown"}). {exc.Message}");
        }
        catch (InvalidOperationException exc)
        {
            return StatusCode(400, "The requested media element couldn't be extracted from the " +
                $"page. {exc.Message}");
        }
        catch (Exception exc)
        {
            return StatusCode(500, $"An unexpected {exc.GetType().Name} ocurred. " + exc.Message);
        }
    }
    
    private async Task<Uri> ExtractMediaSrcUriFromPageAsync(HttpClient client, Uri uri,
        string mediaElementXPath, CancellationToken token)
    {
        string mediaCacheKey = uri + mediaElementXPath;
        lock (pageMediaUrlCache)
        {
            if (pageMediaUrlCache.TryGetValue(mediaCacheKey, out var cachedUriEntry) &&
                (DateTime.UtcNow - cachedUriEntry.Time) < PageMediaUrlCacheTimeout)
            {
                return cachedUriEntry.Uri;
            }
            else
            {
                pageMediaUrlCache.Remove(mediaCacheKey);
            }
        }        

        using var pageRequest = new HttpRequestMessage(HttpMethod.Get, uri);
        CopyRequestHeaders(pageRequest, true, false);
        using var pageResponse = await client.SendAsync(pageRequest,
            HttpCompletionOption.ResponseHeadersRead, token);

        if (!pageResponse.IsSuccessStatusCode)
        {
            throw new HttpRequestException($"The page couldn't be loaded (code {pageResponse.StatusCode}).",
                null, pageResponse.StatusCode);
        }

        HtmlDocument pageDocument = new();
        try
        {
            var responseString = await pageResponse.Content.ReadAsStringAsync(token);
            pageDocument.LoadHtml(responseString);
        }
        catch (Exception exc)
        {
            throw new InvalidOperationException("The retrieved page couldn't be parsed as valid HTML.", exc);
        }

        string? pageMediaUrl;      
        try
        {
            pageMediaUrl = pageDocument.DocumentNode.SelectSingleNode(mediaElementXPath)?
                .GetAttributeValue("src", "");
        }
        catch (Exception exc)
        {
            throw new InvalidOperationException("The specified xpath is invalid or missing.", exc);
        }

        if (pageMediaUrl == null)
        {
            throw new InvalidOperationException("The requested node wasn't found on the page.");
        }
        else if (pageMediaUrl.Trim().Length == 0)
        {
            throw new InvalidOperationException("The value of the 'src' attribute on the " +
                "requested node was either missing, empty or whitespaces only.");
        }
        else if (!TryGetHttpUri(pageMediaUrl, out var pageMediaUri, false))
        {
            throw new InvalidOperationException("The value of the 'src' attribute on the " +
                "requested node was no valid absolute URI.");
        }
        else
        {
            lock (pageMediaUrlCache)
            {
                pageMediaUrlCache[mediaCacheKey] = new CachedMediaUri(pageMediaUri, DateTime.UtcNow);
                return pageMediaUri;
            }
        }
    }

    private HttpClient GetHostClient(string host)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(host, "host");

        lock (hostClients)
        {
            if (!hostClients.TryGetValue(host, out var client))
            {
                client = new HttpClient();
                hostClients[host] = client;
            }
            return client;
        }
    }

    private bool TryGetHttpUri(string? url, [NotNullWhen(true)] out Uri? uri, bool isEncoded = true)
    {
        if (isEncoded)
        {
            url = HttpUtility.UrlDecode(url);
        }
        if (!Uri.TryCreate(url, UriKind.Absolute, out uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            return false;
        }
        else
        {
            return true;
        }
    }

    private void CopyRequestHeaders(HttpRequestMessage target, bool overrideReferer = true,
        bool ignoreRangeHeader = false)
    {
        foreach (var header in forwardedRequestHeaders)
        {
            if (Request.Headers.TryGetValue(header, out var headerValues) &&
                (!ignoreRangeHeader || header != "Range"))
            {
                target.Headers.TryAddWithoutValidation(header, [.. headerValues]);
            }
        }
        if (overrideReferer)
        {
            target.Headers.Referrer = new Uri(
                $"{target.RequestUri?.Scheme}://{target.RequestUri?.Host}");
        }
    }

    private void CopyResponseHeaders(HttpResponseMessage source)
    {
        foreach (var header in source.Headers.Concat(source.Content.Headers))
        {
            if (!ignoredResponseHeaders.Contains(header.Key))
            {
                Response.Headers[header.Key] = header.Value.ToArray();
            }
        }
    }
}