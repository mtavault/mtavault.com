-- Imitates the functions of Multi Theft Auto, so the scripts of a map show what they do without the game.
-- Time is simulated. Afterwards, a car is placed in every marker to find out what happens to it.

local input = { ... }
input = input[1]

-- Scripts can replace every global function, so everything that is needed later is stored here
local type, pairs, ipairs, next, select, tostring, tonumber, error, load = type, pairs, ipairs, next, select, tostring, tonumber, error, load
local rawpcall, setmetatable, getmetatable, rawget, rawset = pcall, setmetatable, getmetatable, rawget, rawset
local unpack, pack, insert, remove, concat = table.unpack, table.pack, table.insert, table.remove, table.concat
local floor, abs, min, max, sqrt, huge = math.floor, math.abs, math.min, math.max, math.sqrt, math.huge
local sin, cos, rad, pi = math.sin, math.cos, math.rad, math.pi
local format, match, gsub, gmatch, sub, lower, upper = string.format, string.match, string.gsub, string.gmatch, string.sub, string.lower, string.upper
local clock, sethook, createThread, resume = os.clock, debug.sethook, coroutine.create, coroutine.resume

local FRAME = 20
-- Milliseconds until the map has started, and for how long a marker is watched
local START_DURATION = 1000
local HIT_DURATION = 12000
local MAX_ELEMENTS = 20000
local MAX_TRIGGERS = 300
-- Below this, it only corrects the place of the car
local MIN_TELEPORT_DISTANCE = 10
-- The car is already moving, so a script that makes it faster can be told from one that sets a speed
local CAR_VELOCITY = { 0.6, 0.35, 0.05 }
local INSTRUCTIONS_PER_CHECK = 5000

---------------------------------------------------------------------------------------------------
-- Time limit
---------------------------------------------------------------------------------------------------

local deadline = clock() + input.seconds
local isExpired = false

local function check()
  if isExpired or clock() > deadline then
    isExpired = true
    error('The time is over', 0)
  end
end

-- Only scripts are stopped, what they have done until then is still shown
local function runLimited(run)
  sethook(check, '', INSTRUCTIONS_PER_CHECK)
  local isComplete, result = rawpcall(run)
  sethook()

  return isComplete, result
end

-- A script could catch the error and go on forever otherwise
local function pcall(...)
  local results = pack(rawpcall(...))
  if isExpired then error('The time is over', 0) end

  return unpack(results, 1, results.n)
end

local function newThread(run)
  local thread = createThread(run)
  sethook(thread, check, '', INSTRUCTIONS_PER_CHECK)

  return thread
end

local function wrapThread(run)
  local thread = newThread(run)

  return function(...)
    local results = pack(resume(thread, ...))
    if not results[1] then error(results[2], 0) end

    return unpack(results, 2, results.n)
  end
end

---------------------------------------------------------------------------------------------------
-- Elements and vectors
---------------------------------------------------------------------------------------------------

-- What is known about an element, which scripts can't see
local data = setmetatable({}, { __mode = 'k' })
-- In the order of their creation. The objects of the map are never changed, which would take long to undo.
local elements = {}
local elementCount = 0
local Element = { __metatable = false }

local Vector = { __metatable = false }

local function toNumber(value, fallback)
  value = tonumber(value)
  if not value or value ~= value or value == huge or value == -huge then return fallback or 0 end

  return value
end

local function newVector(x, y, z)
  if type(x) == 'table' then x, y, z = x.x or x[1], x.y or x[2], x.z or x[3] end

  return setmetatable({ x = toNumber(x), y = toNumber(y), z = toNumber(z) }, Vector)
end

local function isVector(value) return type(value) == 'table' and getmetatable(value) == false and rawget(value, 'x') ~= nil end

local function combine(a, b, calculate)
  if not isVector(a) then a = newVector(a, a, a) end
  if not isVector(b) then b = newVector(b, b, b) end

  return newVector(calculate(a.x, b.x), calculate(a.y, b.y), calculate(a.z, b.z))
end

local vectorMethods = {
  getX = function(self) return self.x end,
  getY = function(self) return self.y end,
  getZ = function(self) return self.z end,
  getLength = function(self) return sqrt(self.x ^ 2 + self.y ^ 2 + self.z ^ 2) end,
  getSquaredLength = function(self) return self.x ^ 2 + self.y ^ 2 + self.z ^ 2 end,
  dot = function(self, other) return self.x * other.x + self.y * other.y + self.z * other.z end,
}
vectorMethods.getNormalized = function(self)
  local length = vectorMethods.getLength(self)

  return length > 0 and self / length or newVector(0, 0, 0)
end
vectorMethods.normalize = function(self)
  local normalized = vectorMethods.getNormalized(self)
  self.x, self.y, self.z = normalized.x, normalized.y, normalized.z

  return true
end

Vector.__index = function(self, key)
  if key == 'length' then return vectorMethods.getLength(self) end
  if key == 'normalized' then return vectorMethods.getNormalized(self) end

  return vectorMethods[key]
end
Vector.__add = function(a, b) return combine(a, b, function(x, y) return x + y end) end
Vector.__sub = function(a, b) return combine(a, b, function(x, y) return x - y end) end
Vector.__mul = function(a, b) return combine(a, b, function(x, y) return x * y end) end
Vector.__div = function(a, b) return combine(a, b, function(x, y) return x / y end) end
Vector.__unm = function(a) return newVector(-a.x, -a.y, -a.z) end
Vector.__eq = function(a, b) return a.x == b.x and a.y == b.y and a.z == b.z end

-- Most functions accept a vector in place of three numbers
local function flatten(...)
  local values, count = {}, 0

  for index = 1, select('#', ...) do
    local value = select(index, ...)
    if isVector(value) then
      values[count + 1], values[count + 2], values[count + 3] = value.x, value.y, value.z
      count = count + 3
    else
      count = count + 1
      values[count] = value
    end
  end

  return unpack(values, 1, count)
end

local function newElement(kind, values, parent)
  elementCount = elementCount + 1
  if elementCount > MAX_ELEMENTS then error('There are too many elements', 0) end

  local element = setmetatable({}, Element)
  values = values or {}
  values.kind = kind
  values.parent = parent
  values.x, values.y, values.z = toNumber(values.x), toNumber(values.y), toNumber(values.z)
  values.rx, values.ry, values.rz = toNumber(values.rx), toNumber(values.ry), toNumber(values.rz)
  data[element] = values
  elements[#elements + 1] = element

  return element
end

local function get(element) return type(element) == 'table' and data[element] or nil end

-- Destroyed elements don't exist for scripts anymore
local function getExisting(element)
  local values = get(element)

  return values and not values.isDestroyed and values or nil
end

local root = newElement('root')
local resourceRoot = newElement('resource', nil, root)
local player = newElement('player', { model = 0 }, root)
local car = newElement('vehicle', { model = 411 }, root)
local camera = newElement('camera', nil, root)
local resource = setmetatable({}, Element)
data[resource] = { kind = 'resource-data' }

local function create(kind, values) return newElement(kind, values, resourceRoot) end

---------------------------------------------------------------------------------------------------
-- Events and timers
---------------------------------------------------------------------------------------------------

local now = 0
local handlers, timers = {}, {}
local sides = {}
local errorCount = 0

local function setEventGlobals(values)
  for _, side in ipairs(sides) do
    for _, name in ipairs({ 'source', 'this', 'eventName' }) do side[name] = values[name] end
  end
  -- Scripts for the server know who has sent an event
  if sides[1] then sides[1].client = values.client end
end

local function call(run, ...)
  local results = pack(pcall(run, ...))
  if not results[1] then
    errorCount = errorCount + 1
    return
  end

  return unpack(results, 2, results.n)
end

local function isInside(element, ancestor)
  for _ = 1, 20 do
    if element == ancestor then return true end

    local values = get(element)
    if not values or not values.parent then return false end
    element = values.parent
  end

  return false
end

local current = {}

local function fire(name, source, ...)
  local list = handlers[name]
  if not list or #list == 0 then return end

  local previous = current
  for _, handler in ipairs({ unpack(list) }) do
    local isHandled = handler.element == source or (handler.isPropagated and isInside(source, handler.element))

    if isHandled and not handler.isRemoved then
      current = { source = source, this = handler.element, eventName = name, client = player }
      setEventGlobals(current)
      call(handler.run, ...)
    end
  end
  current = previous
  setEventGlobals(previous)
end

local function runTimers()
  for _, timer in ipairs({ unpack(timers) }) do
    if not timer.isDone and now >= timer.at then
      timer.at = now + timer.interval
      if timer.left then
        timer.left = timer.left - 1
        timer.isDone = timer.left <= 0
      end
      call(timer.run, unpack(timer.arguments, 1, timer.arguments.n))
    end
  end

  for index = #timers, 1, -1 do
    if timers[index].isDone then remove(timers, index) end
  end
end

local function simulate(duration)
  for _ = 1, duration / FRAME do
    check()
    now = now + FRAME
    runTimers()
    fire('onClientPreRender', root, FRAME)
    fire('onClientRender', root)
    fire('onClientHUDRender', root)
  end
end

---------------------------------------------------------------------------------------------------
-- State that markers change
---------------------------------------------------------------------------------------------------

-- Only has what a script has set, everything else comes from the map
local look = {}
local speed = 1
-- What happens to the car while a marker is watched
local record = {}

local function setLook(key, ...)
  local values = { ... }
  for index, value in ipairs(values) do values[index] = toNumber(value) end
  look[key] = values

  return true
end

-- Sets the place of an element, the player always sits in the car
local function setPlace(element, x, y, z)
  if element == player then element = car end

  local values = getExisting(element)
  if not values then return false end
  values.x, values.y, values.z = toNumber(x, values.x), toNumber(y, values.y), toNumber(z, values.z)
  if element == car then record.hasMoved = true end

  return true
end

local function setRotation(element, x, y, z)
  if element == player then element = car end

  local values = getExisting(element)
  if not values then return false end
  values.rx, values.ry, values.rz = toNumber(x, values.rx), toNumber(y, values.ry), toNumber(z, values.rz)

  return true
end

local function setVelocity(element, x, y, z)
  if element == player then element = car end

  local values = getExisting(element)
  if not values then return false end
  local before = { values.vx or 0, values.vy or 0, values.vz or 0 }
  values.vx, values.vy, values.vz = toNumber(x), toNumber(y), toNumber(z)
  -- Often only used to stop the car
  if element ~= car or values.vx ^ 2 + values.vy ^ 2 + values.vz ^ 2 < 0.0001 then return true end

  local velocity = { before = before, values.vx, values.vy, values.vz }
  if record.hasMoved then record.exitVelocity = velocity else record.velocity = record.velocity or velocity end

  return true
end

---------------------------------------------------------------------------------------------------
-- Functions of the game
---------------------------------------------------------------------------------------------------

local function yes() return true end
local function no() return false end

local function getRows(values)
  local x, y, z = rad(values.rx), rad(values.ry), rad(values.rz)
  local sx, cx, sy, cy, sz, cz = sin(x), cos(x), sin(y), cos(y), sin(z), cos(z)

  return {
    { cz * cy - sz * sx * sy, cy * sz + cz * sx * sy, -cx * sy, 0 },
    { -cx * sz, cz * cx, sx, 0 },
    { cz * sy + cy * sz * sx, sz * sy - cz * cy * sx, cx * cy, 0 },
    { values.x, values.y, values.z, 1 },
  }
end

local easings = {
  Linear = function(t) return t end,
  InQuad = function(t) return t * t end,
  OutQuad = function(t) return t * (2 - t) end,
  InOutQuad = function(t) return t < 0.5 and 2 * t * t or 1 - (2 - 2 * t) ^ 2 / 2 end,
  OutInQuad = function(t) return t < 0.5 and 2 * t * (1 - t) or 0.5 + 2 * (t - 0.5) ^ 2 end,
}

local function getEasing(progress, name)
  -- The other ones only differ on the way, and end at the same value
  return (easings[name] or easings.Linear)(toNumber(progress))
end

local function getDistance(...)
  local values = { flatten(...) }

  return sqrt((toNumber(values[1]) - toNumber(values[4])) ^ 2 + (toNumber(values[2]) - toNumber(values[5])) ^ 2 + (toNumber(values[3]) - toNumber(values[6])) ^ 2)
end

-- From the place of an element to the inside of a marker or a zone
local function isWithin(element, area)
  local inner, outer = getExisting(element == player and car or element), getExisting(area)
  if not inner or not outer then return false end

  return sqrt((inner.x - outer.x) ^ 2 + (inner.y - outer.y) ^ 2 + (inner.z - outer.z) ^ 2) <= max(outer.size or 0, 1)
end

local function getElements(kind)
  local found = {}
  for _, element in ipairs(elements) do
    local values = data[element]
    if values.kind == kind and not values.isDestroyed then found[#found + 1] = element end
  end

  return found
end

local function getSetter(key)
  return function(element, value)
    local values = getExisting(element)
    if not values then return false end
    values[key] = value

    return true
  end
end

local function getGetter(key, fallback)
  return function(element)
    local values = getExisting(element)
    if not values then return false end
    if values[key] == nil then return fallback end

    return values[key]
  end
end

local function createArea(x, y, z, size) return create('colshape', { x = x, y = y, z = z, size = toNumber(size, 1) }) end

local function addTimer(run, interval, times, ...)
  if type(run) == 'string' then
    local name = run
    run = function(...)
      for _, side in ipairs(sides) do
        if type(side[name]) == 'function' then return side[name](...) end
      end
    end
  end
  if type(run) ~= 'function' then return false end

  times = toNumber(times)
  interval = max(toNumber(interval), 50)
  local timer = create('timer')
  data[timer].timer = { run = run, interval = interval, at = now + interval, left = times > 0 and times or nil, arguments = pack(...) }
  insert(timers, data[timer].timer)

  return timer
end

local function getTimer(element)
  local values = getExisting(element)

  return values and values.timer and not values.timer.isDone and values.timer or nil
end

-- Scripts for the server and for the player run at the same place
local function trigger(name, source, ...)
  if not getExisting(source) then source = root end
  fire(name, source, ...)

  return true
end

local function removeFrom(list, isWanted)
  for index, value in ipairs(list or {}) do
    if isWanted(value) then
      value.isRemoved = true
      remove(list, index)
      return true
    end
  end

  return false
end

local function toBits(a, b, calculate) return calculate(floor(toNumber(a)), floor(toNumber(b))) end

local mapHour = toNumber(input.hour, 12)
local requestedModel = 30000

local game = {
  getRootElement = function() return root end,
  getResourceRootElement = function() return resourceRoot end,
  getResourceDynamicElementRoot = function() return resourceRoot end,
  getThisResource = function() return resource end,
  getResourceFromName = no,
  getResourceName = function() return 'map' end,
  getResourceState = function() return 'running' end,
  getLocalPlayer = function() return player end,
  getRandomPlayer = function() return player end,
  getAlivePlayers = function() return { player } end,
  getPlayerCount = function() return 1 end,
  getPlayerName = function() return 'Player' end,
  getPedOccupiedVehicle = function() return car end,
  getPedOccupiedVehicleSeat = function() return 0 end,
  getVehicleOccupant = function() return player end,
  getVehicleController = function() return player end,
  getVehicleOccupants = function() return { [0] = player } end,
  isPedInVehicle = yes,
  isVehicleOnGround = yes,
  getCamera = function() return camera end,
  getCameraTarget = function() return car end,
  getCameraMatrix = function()
    local values = data[car]

    return values.x, values.y - 10, values.z + 3, values.x, values.y, values.z, 0, 70
  end,

  isElement = function(element) return getExisting(element) ~= nil and data[element].kind ~= 'timer' end,
  getElementType = getGetter('kind'),
  getElementModel = getGetter('model', 0),
  setElementModel = getSetter('model'),
  getElementAlpha = getGetter('alpha', 255),
  setElementAlpha = function(element, alpha) return getSetter('alpha')(element, toNumber(alpha, 255)) end,
  getElementDimension = getGetter('dimension', 0),
  setElementDimension = getSetter('dimension'),
  getElementInterior = getGetter('interior', 0),
  getElementHealth = function() return 1000 end,
  getElementID = getGetter('name', ''),
  setElementID = getSetter('name'),
  getElementParent = getGetter('parent', false),
  setElementParent = function(element, parent) return getExisting(parent) ~= nil and not isInside(parent, element) and getSetter('parent')(element, parent) end,
  getElementByID = function(name)
    for _, element in ipairs(elements) do
      if data[element].name == name and not data[element].isDestroyed then return element end
    end

    return false
  end,
  getElementChildren = function(parent, kind)
    local children = {}
    for _, element in ipairs(elements) do
      local values = data[element]
      if values.parent == parent and not values.isDestroyed and (not kind or values.kind == kind) then children[#children + 1] = element end
    end

    return children
  end,
  getElementsByType = function(kind) return getElements(kind) end,
  createElement = function(kind, name) return create(tostring(kind), { name = name }) end,
  destroyElement = function(element)
    local values = getExisting(element)
    if not values or element == root or element == player or element == car or element == resourceRoot then return false end
    values.isDestroyed = true

    return true
  end,
  getElementData = function(element, key)
    local values = getExisting(element)
    local value = values and values.custom and values.custom[key]
    if value == nil then return false end

    return value
  end,
  setElementData = function(element, key, value)
    local values = getExisting(element)
    if not values or key == nil then return false end
    values.custom = values.custom or {}
    values.custom[key] = value

    return true
  end,

  getElementPosition = function(element)
    local values = getExisting(element == player and car or element)
    if not values then return false end

    return values.x, values.y, values.z
  end,
  getElementRotation = function(element)
    local values = getExisting(element == player and car or element)
    if not values then return false end

    return values.rx, values.ry, values.rz
  end,
  getElementVelocity = function(element)
    local values = getExisting(element == player and car or element)
    if not values then return false end

    return values.vx or 0, values.vy or 0, values.vz or 0
  end,
  getElementAngularVelocity = function() return 0, 0, 0 end,
  getVehicleTurnVelocity = function() return 0, 0, 0 end,
  getElementMatrix = function(element)
    local values = getExisting(element == player and car or element)

    return values and getRows(values) or false
  end,
  setElementPosition = function(element, ...) return setPlace(element, flatten(...)) end,
  setElementRotation = function(element, ...) return setRotation(element, flatten(...)) end,
  setElementVelocity = function(element, ...) return setVelocity(element, flatten(...)) end,
  attachElements = function(element, parent, ...)
    local inner, outer = getExisting(element), getExisting(parent)
    if not inner or not outer then return false end

    local x, y, z, rx, ry, rz = flatten(...)
    x, y, z = toNumber(x), toNumber(y), toNumber(z)
    local rows = getRows(outer)
    for index, axis in ipairs({ 'x', 'y', 'z' }) do inner[axis] = rows[4][index] + x * rows[1][index] + y * rows[2][index] + z * rows[3][index] end
    inner.rx, inner.ry, inner.rz = outer.rx + toNumber(rx), outer.ry + toNumber(ry), outer.rz + toNumber(rz)

    return true
  end,

  createObject = function(model, ...)
    local x, y, z, rx, ry, rz, isLowDetail = flatten(...)

    return create('object', { model = toNumber(model), x = x, y = y, z = z, rx = rx, ry = ry, rz = rz, isLowDetail = isLowDetail == true })
  end,
  moveObject = function(object, duration, ...)
    local values = getExisting(object)
    if not values then return false end

    local x, y, z, rx, ry, rz = flatten(...)
    values.move = addTimer(function()
      values.x, values.y, values.z = toNumber(x, values.x), toNumber(y, values.y), toNumber(z, values.z)
      values.rx, values.ry, values.rz = values.rx + toNumber(rx), values.ry + toNumber(ry), values.rz + toNumber(rz)
    end, duration, 1)

    return true
  end,
  stopObject = function(object)
    local timer = getTimer(getExisting(object) and data[object].move)
    if not timer then return false end
    timer.isDone = true

    return true
  end,
  getObjectScale = getGetter('scale', 1),
  setObjectScale = function(object, scale) return getSetter('scale')(object, toNumber(scale, 1)) end,
  setElementDoubleSided = getSetter('isDoubleSided'),
  engineRequestModel = function()
    requestedModel = requestedModel + 1

    return requestedModel
  end,

  createMarker = function(...)
    local x, y, z, kind, size, red, green, blue, alpha = flatten(...)
    local color = { toNumber(red, 0), toNumber(green, 0), toNumber(blue, 255), toNumber(alpha, 255) }

    return create('marker', { x = x, y = y, z = z, shape = lower(tostring(kind or 'checkpoint')), size = toNumber(size, 4), color = color })
  end,
  getMarkerSize = getGetter('size', 4),
  setMarkerSize = function(marker, size) return getSetter('size')(marker, toNumber(size, 4)) end,
  getMarkerType = getGetter('shape', 'checkpoint'),
  setMarkerType = getSetter('shape'),
  getMarkerColor = function(marker)
    local values = getExisting(marker)
    if not values or not values.color then return false end

    return unpack(values.color)
  end,
  setMarkerColor = function(marker, red, green, blue, alpha)
    return getSetter('color')(marker, { toNumber(red), toNumber(green), toNumber(blue), toNumber(alpha, 255) })
  end,
  isElementWithinMarker = isWithin,

  createColSphere = function(...) return createArea(flatten(...)) end,
  createColCuboid = function(...)
    local x, y, z, width, depth, height = flatten(...)
    width, depth, height = toNumber(width), toNumber(depth), toNumber(height)

    return createArea(toNumber(x) + width / 2, toNumber(y) + depth / 2, toNumber(z) + height / 2, max(width, depth, height) / 2)
  end,
  createColTube = function(...)
    local x, y, z, radius, height = flatten(...)

    return createArea(x, y, toNumber(z) + toNumber(height) / 2, max(toNumber(radius), toNumber(height) / 2))
  end,
  isElementWithinColShape = isWithin,
  isInsideColShape = function(area, ...)
    local values = getExisting(area)
    if not values then return false end

    return getDistance(values.x, values.y, values.z, flatten(...)) <= values.size
  end,
  getElementsWithinColShape = function(area) return isWithin(car, area) and { player, car } or {} end,

  addEvent = yes,
  addEventHandler = function(name, element, run, isPropagated)
    if not get(element) or type(run) ~= 'function' then return false end
    handlers[name] = handlers[name] or {}
    insert(handlers[name], { element = element, run = run, isPropagated = isPropagated ~= false })

    return true
  end,
  removeEventHandler = function(name, element, run)
    return removeFrom(handlers[name], function(handler) return handler.element == element and handler.run == run end)
  end,
  triggerEvent = trigger,
  triggerServerEvent = trigger,
  triggerLatentServerEvent = function(name, ...)
    local values = pack(...)
    local first = 1
    while first <= values.n and not get(values[first]) do first = first + 1 end

    return trigger(name, unpack(values, first, values.n))
  end,
  triggerClientEvent = function(first, ...)
    -- The players are optional
    if type(first) == 'string' then return trigger(first, ...) end

    return trigger(...)
  end,

  setTimer = addTimer,
  killTimer = function(element)
    local timer = getTimer(element)
    if not timer then return false end
    timer.isDone = true

    return true
  end,
  isTimer = function(element) return getTimer(element) ~= nil end,
  getTimerDetails = function(element)
    local timer = getTimer(element)
    if not timer then return false end

    return timer.at - now, timer.left or 0, timer.interval
  end,
  resetTimer = function(element)
    local timer = getTimer(element)
    if not timer then return false end
    timer.at = now + timer.interval

    return true
  end,
  getTickCount = function() return now end,
  getRealTime = function()
    return { second = 0, minute = 0, hour = 12, monthday = 1, month = 0, year = 126, weekday = 4, yearday = 0, isdst = 0, timestamp = 1767268800 + floor(now / 1000) }
  end,

  getGameSpeed = function() return speed end,
  setGameSpeed = function(value)
    speed = max(toNumber(value, 1), 0)
    record.speed = min(record.speed or 1, speed)

    return true
  end,

  getWeather = function() return look.weather and look.weather[1] or input.weather, nil end,
  setWeather = function(weather) return setLook('weather', weather) end,
  setWeatherBlended = function(weather) return setLook('weather', weather) end,
  getTime = function()
    local hour = look.hour and look.hour[1] or mapHour

    return floor(hour), floor(hour % 1 * 60 + 0.5)
  end,
  setTime = function(hours, minutes) return setLook('hour', (toNumber(hours) + toNumber(minutes) / 60) % 24) end,
  getSkyGradient = function()
    if not look.sky then return 90, 120, 160, 150, 170, 190 end

    return unpack(look.sky)
  end,
  setSkyGradient = function(a, b, c, d, e, f) return setLook('sky', a or 0, b or 0, c or 0, d or 0, e or 0, f or 0) end,
  resetSkyGradient = function()
    look.sky = nil
    return true
  end,
  getFogDistance = function() return look.fog and look.fog[1] or 100 end,
  setFogDistance = function(distance) return setLook('fog', distance) end,
  resetFogDistance = function()
    look.fog = nil
    return true
  end,
  getFarClipDistance = function() return look.farClip and look.farClip[1] or 800 end,
  setFarClipDistance = function(distance) return setLook('farClip', distance) end,
  resetFarClipDistance = function()
    look.farClip = nil
    return true
  end,
  getWaterColor = function()
    if not look.water then return 85, 85, 65, 240 end

    return look.water[1], look.water[2], look.water[3], 240
  end,
  setWaterColor = function(red, green, blue) return setLook('water', red or 0, green or 0, blue or 0) end,
  resetWaterColor = function()
    look.water = nil
    return true
  end,
  getGravity = function() return 0.008 end,

  getDistanceBetweenPoints3D = getDistance,
  getDistanceBetweenPoints2D = function(...)
    local x1, y1, x2, y2 = ...
    if type(x1) == 'table' then x1, y1, x2, y2 = x1.x, x1.y, y1.x, y1.y end

    return getDistance(x1, y1, 0, x2, y2, 0)
  end,
  getEasingValue = getEasing,
  interpolateBetween = function(...)
    local values = { flatten(...) }
    local share = getEasing(max(0, min(1, toNumber(values[7]))), values[8])
    local function mix(index) return toNumber(values[index]) + (toNumber(values[index + 3]) - toNumber(values[index])) * share end

    return mix(1), mix(2), mix(3)
  end,
  guiGetScreenSize = function() return 1920, 1080 end,
  getScreenFromWorldPosition = no,
  getCursorPosition = no,
  getGroundPosition = function(_, _, z) return z end,
  dxGetTextWidth = function() return 100 end,
  dxGetFontHeight = function() return 15 end,
  tocolor = function(red, green, blue, alpha)
    return toNumber(alpha, 255) * 16777216 + toNumber(red) * 65536 + toNumber(green) * 256 + toNumber(blue)
  end,
  getColorFromString = function(text)
    local red, green, blue = match(tostring(text), '^#(%x%x)(%x%x)(%x%x)')
    if not red then return false end

    return tonumber(red, 16), tonumber(green, 16), tonumber(blue, 16), 255
  end,
  split = function(text, separator)
    local parts = {}
    if type(separator) == 'number' then separator = string.char(separator) end
    for part in gmatch(tostring(text), '[^' .. gsub(tostring(separator), '%W', '%%%0') .. ']+') do parts[#parts + 1] = part end

    return parts
  end,
  base64Decode = function() return '' end,
  base64Encode = function() return '' end,
  teaDecode = function() return '' end,
  bitAnd = function(a, b) return toBits(a, b, function(x, y) return x & y end) end,
  bitOr = function(a, b) return toBits(a, b, function(x, y) return x | y end) end,
  bitXor = function(a, b) return toBits(a, b, function(x, y) return x ~ y end) end,
  bitLShift = function(a, b) return toBits(a, b, function(x, y) return x << y end) end,
  bitRShift = function(a, b) return toBits(a, b, function(x, y) return x >> y end) end,

  Vector3 = newVector,
  Vector2 = function(x, y) return newVector(x, y, 0) end,
  root = root,
  resourceRoot = resourceRoot,
  resource = resource,
  localPlayer = player,
}

game.createColCircle = function(x, y, radius) return createArea(x, y, 0, radius) end
game.createColRectangle = function(x, y, width, height) return game.createColCuboid(x, y, 0, width, height, 0) end
game.triggerLatentClientEvent = function(...)
  if type((...)) == 'string' then return game.triggerLatentServerEvent(...) end

  return game.triggerLatentServerEvent(select(2, ...))
end

---------------------------------------------------------------------------------------------------
-- Functions that only have to exist
---------------------------------------------------------------------------------------------------

-- What a script gets from a function that isn't imitated, so it goes on like in the game
local function getFallback(name)
  if match(name, '^create') or match(name, 'Create') or match(name, '^engineLoad') or match(name, '^play') or match(name, '^guiCreate') then
    return function() return create('other') end
  end
  if match(name, '^get') or match(name, '^is') or match(name, '^has') or match(name, '^xml') or match(name, '^file') or match(name, '^db') or match(name, 'Get') then return no end

  return yes
end

local function addMissing(side, code)
  for name in gmatch(code, '([%a_][%w_]*)%s*%(') do
    if side[name] == nil and not match(code, '%f[%w_]' .. name .. '%s*=[^=]') then side[name] = getFallback(name) end
  end
end

-- Objects also have the functions as methods, like marker:setColor() for setMarkerColor(marker)
local titles = { object = 'Object', marker = 'Marker', vehicle = 'Vehicle', player = 'Player', timer = 'Timer' }

local function findFunction(kind, verb, name)
  for _, title in ipairs({ 'Element', titles[kind] or '', kind == 'player' and 'Ped' or '', '' }) do
    local found = game[verb .. title .. name]
    if type(found) == 'function' then return found end
  end
end

local isTriple = { Position = true, Rotation = true, Velocity = true, AngularVelocity = true }

Element.__index = function(element, key)
  local values = get(element)
  if not values or type(key) ~= 'string' then return end
  if values.fields and values.fields[key] ~= nil then return values.fields[key] end
  if key == 'vehicle' then return car end
  if key == 'destroy' then return values.timer and game.killTimer or game.destroyElement end

  local verb, name = match(key, '^(%l+)(%u.*)$')
  local method = verb and findFunction(values.kind, verb, name)
  if method and verb == 'get' and isTriple[name] then
    return function(self) return newVector(method(self)) end
  end
  if method then return method end
  if verb and (verb == 'get' or verb == 'set' or verb == 'is') then return getFallback(key) end

  local title = upper(sub(key, 1, 1)) .. sub(key, 2)
  local getter = findFunction(values.kind, 'get', title)
  if not getter then return end

  return isTriple[title] and newVector(getter(element)) or getter(element)
end

Element.__newindex = function(element, key, value)
  local values = get(element)
  if not values or type(key) ~= 'string' then return end

  local setter = findFunction(values.kind, 'set', upper(sub(key, 1, 1)) .. sub(key, 2))
  if setter then
    setter(element, value)
    return
  end
  values.fields = values.fields or {}
  values.fields[key] = value
end

local function newClass(creator)
  return setmetatable({ create = creator }, { __call = function(_, ...) return creator(...) end, __metatable = false })
end

game.Object = newClass(game.createObject)
game.Marker = newClass(game.createMarker)
game.Timer = newClass(game.setTimer)
game.ColShape = setmetatable({ Sphere = game.createColSphere, Cuboid = game.createColCuboid, Tube = game.createColTube, Circle = game.createColCircle }, { __metatable = false })

---------------------------------------------------------------------------------------------------
-- Globals of a script. Nothing in here reaches the browser, a file or the network.
---------------------------------------------------------------------------------------------------

local function copy(values)
  local result = {}
  for key, value in pairs(values) do result[key] = value end

  return result
end

-- The game uses Lua 5.1, which has a few more functions and is less strict
local function toWhole(value) return type(value) == 'number' and floor(value) or value end

local function formatText(text, ...)
  local values = pack(...)
  local index = 0
  for flags, kind in gmatch(gsub(text, '%%%%', ''), '%%([%-%+ #0%d%.]*)(%a)') do
    index = index + 1
    if match(kind, '[diuxXoc]') then values[index] = toWhole(tonumber(values[index]) or values[index]) end
  end

  return format(gsub(text, '(%%[%-%+ #0%d%.]*)u', '%1d'), unpack(values, 1, values.n))
end

local function toText(value)
  if type(value) == 'number' and value == floor(value) and abs(value) < 1e15 then return format('%d', value) end

  return tostring(value)
end

local function getRandom(low, high)
  if not low then return math.random() end
  low, high = toWhole(low), toWhole(high)
  if not high then low, high = 1, low end

  return high > low and math.random(low, high) or low
end

-- Lua 5.1 ignores a backslash that has no meaning, newer versions don't accept it
local function fixEscapes(code)
  return (gsub(code, '\\(.)', function(character)
    if match(character, '[abfnrtv\\"\'%d\n]') then return nil end

    return character
  end))
end

local function newSide()
  local side = copy(game)

  local function loadText(code, name)
    if type(code) == 'function' then
      local parts = {}
      for part in code do
        if part == '' then break end
        parts[#parts + 1] = part
      end
      code = concat(parts)
    end
    if type(code) ~= 'string' then return nil, 'This is no script' end

    addMissing(side, code)
    local run = load(code, '=script', 't', side)
    if run then return run end

    return load(fixEscapes(code), '=script', 't', side)
  end

  side._G = side
  side._VERSION = 'Lua 5.1'
  side.type = function(...)
    if select('#', ...) == 0 then error('There is no value') end

    return get((...)) and 'userdata' or type((...))
  end
  side.pairs, side.ipairs, side.next, side.select = pairs, ipairs, next, select
  side.tonumber, side.tostring = tonumber, toText
  side.error, side.pcall, side.rawget, side.rawset = error, pcall, rawget, rawset
  side.rawequal, side.setmetatable, side.getmetatable = rawequal, setmetatable, getmetatable
  side.assert = assert
  side.xpcall = function(run, onError, ...)
    local results = pack(pcall(run, ...))
    if results[1] then return unpack(results, 1, results.n) end

    return false, onError(results[2])
  end
  side.unpack = unpack
  side.print = yes
  side.collectgarbage = function() return 0 end
  side.load, side.loadstring = loadText, loadText
  side.setfenv = function(run) return run end
  side.getfenv = function() return side end

  side.string = copy(string)
  side.string.dump = nil
  side.string.format = formatText
  side.string.gfind = gmatch
  side.math = copy(math)
  side.math.mod = math.fmod
  side.math.pow = function(a, b) return a ^ b end
  side.math.random = getRandom
  side.math.randomseed = yes
  side.math.log10 = function(value) return math.log(value, 10) end
  side.math.ldexp = function(a, b) return a * 2.0 ^ b end
  side.math.atan2 = math.atan
  side.table = copy(table)
  side.table.getn = function(list) return #list end
  side.table.maxn = function(list)
    local highest = 0
    for key in pairs(list) do
      if type(key) == 'number' then highest = max(highest, key) end
    end

    return highest
  end
  side.table.foreach = function(list, run)
    for key, value in pairs(list) do run(key, value) end
  end
  side.table.foreachi = function(list, run)
    for key, value in ipairs(list) do run(key, value) end
  end
  side.utf8 = copy(utf8)
  side.coroutine = copy(coroutine)
  side.coroutine.create, side.coroutine.wrap = newThread, wrapThread
  side.os = { clock = function() return now / 1000 end, time = function() return 1767268800 + floor(now / 1000) end, date = function() return '01/01/26 12:00:00' end }

  -- Functions of other resources
  local export = setmetatable({}, { __index = function() return no end, __metatable = false })
  side.exports = setmetatable({}, { __index = function() return export end, __metatable = false })
  side.call = no

  return side, loadText
end

---------------------------------------------------------------------------------------------------
-- Snapshots, so every marker starts from the same state
---------------------------------------------------------------------------------------------------

local sceneryCount = 0

local function takeSnapshot()
  local snapshot = { elements = {}, handlers = {}, timers = {}, look = copy(look), count = #elements }

  for index = sceneryCount + 1, #elements do snapshot.elements[elements[index]] = copy(data[elements[index]]) end
  for name, list in pairs(handlers) do snapshot.handlers[name] = { unpack(list) } end
  for index, timer in ipairs(timers) do snapshot.timers[index] = { timer = timer, values = copy(timer) } end

  return snapshot
end

local function restoreSnapshot(snapshot)
  for index = #elements, snapshot.count + 1, -1 do elements[index] = nil end
  elementCount = #elements

  for element, values in pairs(snapshot.elements) do
    local target = data[element]
    for key in pairs(target) do target[key] = nil end
    for key, value in pairs(values) do target[key] = value end
  end

  handlers, timers = {}, {}
  for name, list in pairs(snapshot.handlers) do
    handlers[name] = { unpack(list) }
    for _, handler in ipairs(list) do handler.isRemoved = nil end
  end
  for index, saved in ipairs(snapshot.timers) do
    for key in pairs(saved.timer) do saved.timer[key] = nil end
    for key, value in pairs(saved.values) do saved.timer[key] = value end
    timers[index] = saved.timer
  end

  look = copy(snapshot.look)
  speed = 1
end

---------------------------------------------------------------------------------------------------
-- What happens in a marker
---------------------------------------------------------------------------------------------------

local lookKeys = { 'weather', 'hour', 'sky', 'farClip', 'fog', 'water' }

local function isSame(a, b)
  if not a or not b then return a == b end
  for index, value in ipairs(a) do
    if abs(value - (b[index] or 0)) > 0.5 then return false end
  end

  return true
end

local function getChangedLook(before)
  local changed = {}
  for _, key in ipairs(lookKeys) do
    if not isSame(before[key], look[key]) then changed[key] = true end
  end

  return changed
end

-- Either a fixed velocity, or how much faster the car gets
local function describeVelocity(velocity)
  if not velocity then return end

  local before = velocity.before
  local x, y, z = velocity[1], velocity[2], velocity[3]
  local old, new = sqrt(before[1] ^ 2 + before[2] ^ 2 + before[3] ^ 2), sqrt(x * x + y * y + z * z)
  if old < 0.01 then return { velocity = { x, y, z } } end

  local similarity = (x * before[1] + y * before[2] + z * before[3]) / (old * new)
  if similarity > 0.9999 then return { factor = new / old } end
  -- Only lifts the car up
  if abs(x - before[1]) < 0.001 and abs(y - before[2]) < 0.001 then return { velocity = { 0, 0, z - before[3] } } end

  return { velocity = { x, y, z } }
end

-- Many scripts only give the car its old velocity back, which says nothing about the map
local function getExitVelocity(velocity)
  if not velocity then return end

  return describeVelocity({ before = CAR_VELOCITY, unpack(velocity) }).velocity
end

-- `usual` is what also happens without any marker
local function watch(place, usual, hit)
  local values = data[car]
  values.x, values.y, values.z = place.x, place.y, place.z
  values.rx, values.ry, values.rz = 0, 0, 0
  values.vx, values.vy, values.vz = unpack(CAR_VELOCITY)
  local before = copy(look)
  record = {}

  local isComplete = runLimited(function()
    hit()
    simulate(HIT_DURATION)
  end)
  -- A half finished change would show something that doesn't exist
  if not isComplete then return end

  local result = {}
  local changed = getChangedLook(before)
  for key in pairs(usual.changed or {}) do changed[key] = nil end

  if next(changed) then result.look = copy(look) end
  if record.velocity and not usual.hasVelocity then result.boost = describeVelocity(record.velocity) end
  if result.boost and result.boost.factor and abs(result.boost.factor - 1) < 0.02 then result.boost = nil end
  if record.speed and record.speed < 0.99 and not usual.hasSpeed then result.gameSpeed = record.speed end

  local distance = sqrt((values.x - place.x) ^ 2 + (values.y - place.y) ^ 2 + (values.z - place.z) ^ 2)
  if record.hasMoved and not usual.hasMoved and distance > MIN_TELEPORT_DISTANCE then
    result.teleport = { position = { values.x, values.y, values.z }, rotation = { values.rx, values.ry, values.rz }, velocity = getExitVelocity(record.exitVelocity) }
  end

  return next(result) and result or nil, { changed = changed, hasVelocity = record.velocity ~= nil, hasSpeed = record.speed ~= nil and record.speed < 0.99, hasMoved = record.hasMoved }
end

local function hitMarker(marker, element)
  fire('onClientMarkerHit', marker, element, true)
  fire('onMarkerHit', marker, element, true)
  if element == player then fire('onPlayerMarkerHit', player, marker, true) end
end

local function hitArea(area, element)
  fire('onClientColShapeHit', area, element, true)
  fire('onColShapeHit', area, element, true)
  fire('onClientElementColShapeHit', element, area, true)
  fire('onElementColShapeHit', element, area, true)
end

local function findTriggers(snapshot)
  local far = { x = 0, y = 0, z = -5000 }
  local _, usual = watch(far, {}, yes)
  restoreSnapshot(snapshot)
  if not usual then return {} end

  local found = {}
  local candidates = getElements('marker')
  for _, area in ipairs(getElements('colshape')) do candidates[#candidates + 1] = area end

  for index = 1, min(#candidates, MAX_TRIGGERS) do
    if isExpired then break end

    local element = candidates[index]
    local place = copy(data[element])
    local hit = place.kind == 'marker' and hitMarker or hitArea

    -- Some scripts wait for the player, others for the car
    local effect = watch(place, usual, function() hit(element, player) end)
    restoreSnapshot(snapshot)
    if not effect and not isExpired then
      effect = watch(place, usual, function() hit(element, car) end)
      restoreSnapshot(snapshot)
    end

    if effect then
      effect.position = { place.x, place.y, place.z }
      effect.size = place.size
      found[#found + 1] = effect
    end
  end

  return found
end

---------------------------------------------------------------------------------------------------
-- Results
---------------------------------------------------------------------------------------------------

local function encode(value)
  if type(value) == 'number' then return gsub(format('%.4f', toNumber(value)), '%.?0+$', '') end
  if type(value) == 'boolean' then return tostring(value) end
  if type(value) == 'string' then return '"' .. gsub(value, '[^%w #_%-]', '') .. '"' end

  local parts = {}
  if value.isList or #value > 0 then
    for index, item in ipairs(value) do parts[index] = encode(item) end

    return '[' .. concat(parts, ',') .. ']'
  end
  for key, item in pairs(value) do parts[#parts + 1] = '"' .. key .. '":' .. encode(item) end

  return '{' .. concat(parts, ',') .. '}'
end

local function toList(values)
  values.isList = true

  return values
end

-- Objects for other dimensions are never seen, and the game shows the ones with less detail only from far away
local function isShown(values)
  local dimension = toNumber(values.dimension)

  return not values.isDestroyed and not values.isLowDetail and (dimension == 0 or dimension == -1)
end

local function getObjects()
  local objects = toList({})
  for index = sceneryCount + 1, #elements do
    local values = data[elements[index]]
    if values.kind == 'object' and isShown(values) then
      objects[#objects + 1] = {
        toNumber(values.model), values.x, values.y, values.z, values.rx, values.ry, values.rz,
        toNumber(values.scale, 1), max(0, min(1, toNumber(values.alpha, 255) / 255)), values.isDoubleSided and 1 or 0,
      }
    end
  end

  return objects
end

local function getMarkers()
  local markers = toList({})
  for _, element in ipairs(getElements('marker')) do
    local values = data[element]
    if not values.isFromMap and isShown(values) then
      markers[#markers + 1] = { type = tostring(values.shape), position = { values.x, values.y, values.z }, size = toNumber(values.size), color = values.color }
    end
  end

  return markers
end

local function getNumbers(line)
  local values = {}
  for value in gmatch(line, '[^ ]+') do values[#values + 1] = tonumber(value) end

  return values
end

local function addScenery()
  for line in gmatch(input.objects, '[^\n]+') do
    local model, x, y, z, rx, ry, rz = unpack(getNumbers(line))
    newElement('object', { model = model, x = x, y = y, z = z, rx = rx, ry = ry, rz = rz }, resourceRoot)
  end
  sceneryCount = #elements

  for line in gmatch(input.markers, '[^\n]+') do
    local numbers, shape, name = match(line, '^([^|]*)|([^|]*)|(.*)$')
    local x, y, z, size, red, green, blue, alpha = unpack(getNumbers(numbers))
    newElement('marker', { x = x, y = y, z = z, size = size, color = { red, green, blue, alpha }, shape = shape, name = name, isFromMap = true }, resourceRoot)
  end
end

local function run()
  -- The player and the car change with every marker, so they come after the scenery
  for _, element in ipairs({ player, car }) do
    for index, other in ipairs(elements) do
      if other == element then remove(elements, index) end
    end
  end
  addScenery()
  insert(elements, player)
  insert(elements, car)

  local server, loadServer = newSide()
  local client, loadClient = newSide()
  sides[1], sides[2] = server, client

  local started = 0
  local function start(loadScript, code)
    local script = loadScript((gsub(code, '^\239\187\191', '')))
    if not script then
      errorCount = errorCount + 1
      return
    end
    started = started + 1
    call(script)
  end

  for _, script in ipairs(input.scripts) do
    if script.type ~= 'client' then start(loadServer, script.code) end
  end
  fire('onResourceStart', resourceRoot, resource)
  for _, script in ipairs(input.scripts) do
    if script.type ~= 'server' then start(loadClient, script.code) end
  end
  fire('onClientResourceStart', resourceRoot, resource)
  fire('onRaceStateChanging', root, 'Running', 'GridCountdown')
  simulate(START_DURATION)

  return started
end

local isStarted, started = runLimited(run)
local result = { objects = getObjects(), markers = getMarkers(), look = look, triggers = toList({}), isStarted = isStarted and started > 0 }

if result.isStarted then
  local snapshot = takeSnapshot()
  result.look = snapshot.look
  result.triggers = toList(findTriggers(snapshot))
end

result.isExpired = isExpired
result.errorCount = errorCount

return (encode(result))
