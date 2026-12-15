import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../../constants/colors";
import { FONTS } from "../../../constants/typography";
import { RADIUS } from "../../../constants/spacing";
import type { ChatMessageOf } from "../../../utils/ask/chatTypes";
import { askStyles, botBubbleStyle } from "../askStyles";
import type { AskMessageActions, AskMessageEnv } from "./types";

/** 안내 흐름이 버튼으로 되묻는 말풍선. 고르면 버튼은 사라진다. */
export function QuestionMessage({ item, appMode, actions }: { item: ChatMessageOf<"question">; appMode: boolean; actions: AskMessageActions }) {
  return (
    <View style={botBubbleStyle(appMode)}>
      <Text style={askStyles.botText}>{item.node.text}</Text>
      {item.chosen === null ? (
        <View style={askStyles.options}>
          {item.node.options.map((option) => (
            <TouchableOpacity
              key={option.next + option.label}
              style={askStyles.option}
              activeOpacity={0.7}
              onPress={() => actions.choose(item, option.label, option.next)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
            >
              <Text style={askStyles.optionText}>{option.label}</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      {item.viaServer ? <Text style={askStyles.checked}>질문 뜻을 풀어 찾은 안내예요</Text> : null}
    </View>
  );
}

/** 인사에 앱이 바로 하는 답 — 요즘 많이 찾는 안내(없으면 기본 안내) 칩. */
export function GreetingMessage({ item, env, actions }: { item: ChatMessageOf<"greeting">; env: AskMessageEnv; actions: AskMessageActions }) {
  const { appMode, onOpenNotice } = env;
  return (
    <View style={botBubbleStyle(appMode)}>
      <Text style={askStyles.botText}>안녕하세요! 학교에서 궁금한 걸 편하게 물어보세요.</Text>
      {item.chosen === null && item.guides.length > 0 ? (
        <>
          <Text style={askStyles.followTitle}>{item.trending ? "지금 뜨는 안내" : item.popular ? "요즘 많이 찾는 안내" : "이런 걸 물어볼 수 있어요"}</Text>
          <View style={styles.examples}>
            {item.guides.map((guide) => (
              <TouchableOpacity
                key={`${guide.flowId}/${guide.nodeId}`}
                style={styles.example}
                activeOpacity={0.7}
                onPress={() => actions.chooseGuide(item, guide)}
                accessibilityRole="button"
                accessibilityLabel={`${guide.label} 안내 보기`}
              >
                <Text style={styles.exampleText}>{guide.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : null}
      {onOpenNotice && item.notices?.length ? (
        <>
          <Text style={askStyles.followTitle}>많이 본 공지</Text>
          {item.notices.map((notice, index) => (
            <TouchableOpacity
              key={notice.id}
              style={styles.notice}
              activeOpacity={0.7}
              onPress={() => onOpenNotice(notice.id)}
              accessibilityRole="button"
              accessibilityLabel={`많이 본 공지 ${index + 1}위, ${notice.title}`}
            >
              <Text style={styles.noticeRank}>{index + 1}</Text>
              <Text style={styles.noticeTitle} numberOfLines={1}>{notice.title}</Text>
            </TouchableOpacity>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32 },
  noticeRank: { minWidth: 16, fontSize: 13, fontWeight: "700", color: COLORS.primary },
  noticeTitle: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  examples: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  example: {
    paddingHorizontal: 12,
    height: 34,
    justifyContent: "center",
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  exampleText: { fontSize: 13, fontFamily: FONTS.medium, color: COLORS.textPrimary },
});
