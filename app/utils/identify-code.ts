/** The API has to calculate the same fingerprints, in its map-fingerprint.ts */
export const getIdentifyCode = (baseUrl: string) => `local API_URL = "${baseUrl}/resource/identify?fingerprints="

local function addHashes(node, hashes)
    local attributes = xmlNodeGetAttributes(node)
    local x, y, z = tonumber(attributes.posX), tonumber(attributes.posY), tonumber(attributes.posZ)

    if x and y and z then
        local name, model = xmlNodeGetName(node), attributes.model or ""
        local text = ("%s,%s,%d,%d,%d"):format(name, model, math.floor(x + 0.5), math.floor(y + 0.5), math.floor(z + 0.5))
        hashes[hash("sha256", text):lower():sub(1, 8)] = true
    end

    for _, child in ipairs(xmlNodeGetChildren(node)) do
        addHashes(child, hashes)
    end
end

-- Returns nothing if the map has too few elements
function getMapFingerprint(resourceName)
    local path = ":" .. resourceName .. "/"
    local meta = xmlLoadFile(path .. "meta.xml", true)
    if not meta then return end

    local hashes = {}

    for _, node in ipairs(xmlNodeGetChildren(meta)) do
        local src = xmlNodeGetName(node) == "map" and xmlNodeGetAttribute(node, "src")
        local map = src and xmlLoadFile(path .. src, true)

        if map then
            addHashes(map, hashes)
            xmlUnloadFile(map)
        end
    end

    xmlUnloadFile(meta)

    local sorted = {}
    for value in pairs(hashes) do sorted[#sorted + 1] = value end
    if #sorted < 16 then return end

    table.sort(sorted)
    return "1-" .. table.concat(sorted, "", 1, math.min(#sorted, 64))
end

-- Calls back with the best match, or with nothing if the map is unknown or the request failed
function identifyMap(resourceName, callback)
    local fingerprint = getMapFingerprint(resourceName)
    if not fingerprint then return callback() end

    fetchRemote(API_URL .. fingerprint, {}, function(body, info)
        local result = info.success and fromJSON(body)
        callback(result and result.data[1].matches[1])
    end)
end

identifyMap("race-my-map", function(match)
    if not match then return outputServerLog("Not found on mtavault") end

    local percent = math.floor(match.similarity * 100 + 0.5)
    outputServerLog(("%s %s (%d%%)"):format(match.upload.name, match.versions[1], percent))
end)`;
