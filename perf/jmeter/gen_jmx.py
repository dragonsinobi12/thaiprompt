"""Generate perf/jmeter/thaiprompt.jmx (JMeter 5.6.x)."""
from xml.sax.saxutils import escape as e
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "thaiprompt.jmx")

def http(name, path, method="GET", headers=None, children=""):
    return f'''
<HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="{e(name)}">
  <stringProp name="HTTPSampler.path">{e(path)}</stringProp>
  <boolProp name="HTTPSampler.follow_redirects">true</boolProp>
  <stringProp name="HTTPSampler.method">{method}</stringProp>
  <boolProp name="HTTPSampler.use_keepalive">true</boolProp>
  <boolProp name="HTTPSampler.postBodyRaw">false</boolProp>
  <elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables">
    <collectionProp name="Arguments.arguments"/>
  </elementProp>
</HTTPSamplerProxy>
<hashTree>{headers or ""}{assert_code()}{children}</hashTree>'''

def assert_code():
    return '''
<ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="HTTP 200">
  <collectionProp name="Asserion.test_strings"><stringProp name="49586">200</stringProp></collectionProp>
  <stringProp name="Assertion.custom_message"></stringProp>
  <stringProp name="Assertion.test_field">Assertion.response_code</stringProp>
  <boolProp name="Assertion.assume_success">false</boolProp>
  <intProp name="Assertion.test_type">8</intProp>
</ResponseAssertion><hashTree/>'''

def assert_text(name, text):
    return f'''
<ResponseAssertion guiclass="AssertionGui" testclass="ResponseAssertion" testname="{e(name)}">
  <collectionProp name="Asserion.test_strings"><stringProp name="0">{e(text)}</stringProp></collectionProp>
  <stringProp name="Assertion.custom_message"></stringProp>
  <stringProp name="Assertion.test_field">Assertion.response_data</stringProp>
  <boolProp name="Assertion.assume_success">false</boolProp>
  <intProp name="Assertion.test_type">16</intProp>
</ResponseAssertion><hashTree/>'''

def json_exists(name, path):
    return f'''
<JSONPathAssertion guiclass="JSONPathAssertionGui" testclass="JSONPathAssertion" testname="{e(name)}">
  <stringProp name="JSON_PATH">{e(path)}</stringProp>
  <stringProp name="EXPECTED_VALUE"></stringProp>
  <boolProp name="JSONVALIDATION">false</boolProp>
  <boolProp name="EXPECT_NULL">false</boolProp>
  <boolProp name="INVERT">false</boolProp>
  <boolProp name="ISREGEX">false</boolProp>
</JSONPathAssertion><hashTree/>'''

def extract(name, var, path, default):
    # match 0 = random item → each user browses different posts/profiles
    return f'''
<JSONPostProcessor guiclass="JSONPostProcessorGui" testclass="JSONPostProcessor" testname="{e(name)}">
  <stringProp name="JSONPostProcessor.referenceNames">{var}</stringProp>
  <stringProp name="JSONPostProcessor.jsonPathExprs">{e(path)}</stringProp>
  <stringProp name="JSONPostProcessor.match_numbers">0</stringProp>
  <stringProp name="JSONPostProcessor.defaultValues">{e(default)}</stringProp>
</JSONPostProcessor><hashTree/>'''

def sla():
    return '''
<DurationAssertion guiclass="DurationAssertionGui" testclass="DurationAssertion" testname="SLA (ms) = ${__P(sla,3000)}">
  <stringProp name="DurationAssertion.duration">${__P(sla,3000)}</stringProp>
</DurationAssertion><hashTree/>'''

def tx(name, body):
    return f'''
<TransactionController guiclass="TransactionControllerGui" testclass="TransactionController" testname="{e(name)}">
  <boolProp name="TransactionController.includeTimers">false</boolProp>
  <boolProp name="TransactionController.parent">false</boolProp>
</TransactionController>
<hashTree>{body}</hashTree>'''

def think():
    # Flow Control Action (ไม่ถูกบันทึกเป็นผลลัพธ์) = เวลาที่ผู้ใช้อ่านหน้าก่อนกดเมนูถัดไป
    return """
<TestAction guiclass="TestActionGui" testclass="TestAction" testname="Think time (${__P(think,1000)}ms + 0-1000ms)">
  <intProp name="ActionProcessor.action">1</intProp>
  <intProp name="ActionProcessor.target">0</intProp>
  <stringProp name="ActionProcessor.duration">${__longSum(${__P(think,1000)},${__Random(0,1000)})}</stringProp>
</TestAction><hashTree/>"""

def headers(items, name="HTTP Header Manager"):
    hs = "".join(f'''
    <elementProp name="" elementType="Header"><stringProp name="Header.name">{e(k)}</stringProp><stringProp name="Header.value">{e(v)}</stringProp></elementProp>''' for k, v in items)
    return f'''
<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="{e(name)}">
  <collectionProp name="HeaderManager.headers">{hs}
  </collectionProp>
</HeaderManager><hashTree/>'''

HTML = headers([("Accept", "text/html,application/xhtml+xml")], "Accept: HTML")
FEED = "/api/posts?tab=all&sort=${__RandomFromMultipleVars(s1|s1|s2|s3|s4,sort)}&limit=12"

def thread_group(name, threads_prop, default_threads, body):
    return f'''
<ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="{e(name)}">
  <stringProp name="ThreadGroup.num_threads">${{__P({threads_prop},{default_threads})}}</stringProp>
  <stringProp name="ThreadGroup.ramp_time">${{__P(rampup,10)}}</stringProp>
  <boolProp name="ThreadGroup.scheduler">true</boolProp>
  <stringProp name="ThreadGroup.duration">${{__P(duration,60)}}</stringProp>
  <stringProp name="ThreadGroup.delay">0</stringProp>
  <boolProp name="ThreadGroup.same_user_on_next_iteration">true</boolProp>
  <stringProp name="ThreadGroup.on_sample_error">continue</stringProp>
  <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller">
    <stringProp name="LoopController.loops">-1</stringProp>
    <boolProp name="LoopController.continue_forever">false</boolProp>
  </elementProp>
</ThreadGroup>
<hashTree>{body}</hashTree>'''

visitor = (
    tx("01 Home",
       http("GET / (HTML)", "/", headers=HTML, children=assert_text("has app shell", "ThaiPrompt") + sla())
       + http("GET /api/posts (feed)", FEED, children=json_exists("items[]", "$.items") + sla()
              + extract("postId", "postId", "$.items[*].id", "p1") + extract("handle", "handle", "$.items[*].author.handle", "thaiprompt")))
    + think()
    + tx("02 Feed - next page",
         http("GET /api/posts (page 2)", FEED + "&cursor=12", children=json_exists("items[]", "$.items") + sla()))
    + think()
    + tx("03 Trending",
         http("GET /trending (HTML)", "/trending", headers=HTML, children=sla()))
    + think()
    + tx("04 Post detail",
         http("GET /post/{id} (HTML)", "/post/${postId}", headers=HTML, children=sla())
         + http("GET /api/posts/{id}/comments", "/api/posts/${postId}/comments", children=sla()))
    + think()
    + tx("05 Profile",
         http("GET /u/{handle} (HTML)", "/u/${handle}", headers=HTML, children=sla())
         + http("GET /api/posts?author (profile works)", "/api/posts?author=${handle}&tab=all&sort=new&limit=12", children=sla()))
    + think()
    + tx("06 Search",
         http("GET /api/posts?q (search)", "/api/posts?tab=all&sort=popular&limit=12&q=${__urlencode(${__RandomFromMultipleVars(kw1|kw2|kw3|kw4)})}", children=json_exists("items[]", "$.items") + sla()))
    + think()
    + tx("07 Rewards & leaderboard",
         http("GET /rewards (HTML)", "/rewards", headers=HTML, children=sla())
         + http("GET /api/leaderboard", "/api/leaderboard?period=week", children=sla())
         + http("GET /api/rewards", "/api/rewards", children=sla()))
    + think()
)

member_cookie = f'''
<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="Session cookie (-Jsession=...)">
  <collectionProp name="HeaderManager.headers">
    <elementProp name="" elementType="Header"><stringProp name="Header.name">Cookie</stringProp><stringProp name="Header.value">${{__P(cookieName,__Secure-next-auth.session-token)}}=${{__P(session,)}}</stringProp></elementProp>
  </collectionProp>
</HeaderManager><hashTree/>'''

member = member_cookie + (
    tx("M1 Me", http("GET /api/me", "/api/me", children=json_exists("logged in", "$.id") + sla()))
    + tx("M2 Home (member)", http("GET /api/posts (member feed)", FEED, children=sla()
         + extract("postId", "postId", "$.items[*].id", "p1")))
    + think()
    + tx("M3 Post detail (member)", http("GET /post/{id} (member)", "/post/${postId}", headers=HTML, children=sla()))
    + think()
    + tx("M4 Saved", http("GET /saved (HTML)", "/saved", headers=HTML, children=sla())
         + http("GET /api/posts?saved", "/api/posts?tab=all&sort=new&limit=12&saved=1", children=sla()))
    + think()
    + tx("M5 Settings", http("GET /settings (HTML)", "/settings", headers=HTML, children=sla()))
    + think()
)

plan = f'''<?xml version="1.0" encoding="UTF-8"?>
<!-- ThaiPrompt Performance Test — สร้างด้วย gen_jmx.py · ทดสอบแบบอ่านอย่างเดียว (ไม่โพสต์/ไม่ให้คะแนน จึงไม่ทำให้ข้อมูลจริงเปลี่ยน) -->
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
<hashTree>
<TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="ThaiPrompt Performance Test">
  <boolProp name="TestPlan.functional_mode">false</boolProp>
  <boolProp name="TestPlan.serialize_threadgroups">false</boolProp>
  <elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments" testname="User Defined Variables">
    <collectionProp name="Arguments.arguments">
      <elementProp name="s1" elementType="Argument"><stringProp name="Argument.name">s1</stringProp><stringProp name="Argument.value">popular</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="s2" elementType="Argument"><stringProp name="Argument.name">s2</stringProp><stringProp name="Argument.value">trending</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="s3" elementType="Argument"><stringProp name="Argument.name">s3</stringProp><stringProp name="Argument.value">rating</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="s4" elementType="Argument"><stringProp name="Argument.name">s4</stringProp><stringProp name="Argument.value">new</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="kw1" elementType="Argument"><stringProp name="Argument.name">kw1</stringProp><stringProp name="Argument.value">สรุป</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="kw2" elementType="Argument"><stringProp name="Argument.name">kw2</stringProp><stringProp name="Argument.value">อีเมล</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="kw3" elementType="Argument"><stringProp name="Argument.name">kw3</stringProp><stringProp name="Argument.value">การตลาด</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
      <elementProp name="kw4" elementType="Argument"><stringProp name="Argument.name">kw4</stringProp><stringProp name="Argument.value">code</stringProp><stringProp name="Argument.metadata">=</stringProp></elementProp>
    </collectionProp>
  </elementProp>
</TestPlan>
<hashTree>
<ConfigTestElement guiclass="HttpDefaultsGui" testclass="ConfigTestElement" testname="HTTP Request Defaults (-Jhost -Jprotocol -Jport)">
  <stringProp name="HTTPSampler.domain">${{__P(host,thaiprompt.vercel.app)}}</stringProp>
  <stringProp name="HTTPSampler.port">${{__P(port,443)}}</stringProp>
  <stringProp name="HTTPSampler.protocol">${{__P(protocol,https)}}</stringProp>
  <stringProp name="HTTPSampler.contentEncoding">UTF-8</stringProp>
  <stringProp name="HTTPSampler.connect_timeout">10000</stringProp>
  <stringProp name="HTTPSampler.response_timeout">30000</stringProp>
  <elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="User Defined Variables">
    <collectionProp name="Arguments.arguments"/>
  </elementProp>
  <stringProp name="HTTPSampler.implementation">HttpClient4</stringProp>
</ConfigTestElement><hashTree/>
<CookieManager guiclass="CookiePanel" testclass="CookieManager" testname="HTTP Cookie Manager">
  <collectionProp name="CookieManager.cookies"/>
  <boolProp name="CookieManager.clearEachIteration">false</boolProp>
  <boolProp name="CookieManager.controlledByThreadGroup">false</boolProp>
</CookieManager><hashTree/>
{headers([("Accept", "application/json"), ("Accept-Encoding", "gzip, deflate, br"), ("Accept-Language", "th-TH,th;q=0.9"), ("User-Agent", "${__P(userAgent,Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML\\, like Gecko) Chrome/141.0 Safari/537.36 ThaiPrompt-LoadTest)}")], "Default headers")}
{thread_group("Visitors (guest browsing)", "threads", 10, visitor)}
{thread_group("Members (logged in, needs -Jsession)", "members", 0, member)}
</hashTree>
</hashTree>
</jmeterTestPlan>
'''
open(OUT, "w", encoding="utf-8").write(plan)
print("wrote", OUT)
